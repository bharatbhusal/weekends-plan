import { sourceConfigs } from "@/config/sources";
import { createIngester } from "./registry";
import { NormalizedEvent } from "@/types/event";
import { deduplicate } from "@/services/deduplicator";
import { generalizeCity } from "@/lib/city-aliases";

export interface IngestionResult {
  totalFetched: number;
  totalUnique: number;
  inserted: number;
  modified: number;
  sourceResults: Array<{
    source: string;
    count: number;
    error?: string;
  }>;
}

export async function runIngestionPipeline(): Promise<IngestionResult> {
  console.log("=== Starting ingestion pipeline ===");

  const enabledSources = sourceConfigs.filter((s) => s.enabled);
  let allEvents: NormalizedEvent[] = [];
  const sourceResults: IngestionResult["sourceResults"] = [];

  const tasks = enabledSources.map(async (source) => {
    try {
      const ingester = createIngester(source.id);
      if (!ingester) {
        throw new Error(`No ingester registered for source: ${source.id}`);
      }

      console.log(`Fetching from [${source.name}] (${source.type})...`);
      const events = await ingester.fetch();
      console.log(`  -> ${events.length} events from ${source.name}`);

      sourceResults.push({
        source: source.name,
        count: events.length,
      });
      return events;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  -> Failed [${source.name}]: ${msg}`);
      sourceResults.push({
        source: source.name,
        count: 0,
        error: msg,
      });
      return [];
    }
  });

  const resolved = await Promise.allSettled(tasks);
  for (const r of resolved) {
    if (r.status === "fulfilled") allEvents.push(...r.value);
  }

  if (allEvents.length === 0) {
    console.log("No events fetched from any source.");
    return {
      totalFetched: 0,
      totalUnique: 0,
      inserted: 0,
      modified: 0,
      sourceResults,
    };
  }

  const { MongoClient, MongoBulkWriteError } = await import("mongodb");
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");

  const client = new MongoClient(uri, {
    maxPoolSize: 5,
    minPoolSize: 0,
    maxIdleTimeMS: 5000,
    serverSelectionTimeoutMS: 5000,
  });

  try {
    await client.connect();
    const db = client.db("events_db");
    const collection = db.collection<NormalizedEvent>("municipal_events");

    // Blacklisting is stored on the event documents themselves. Skip any
    // incoming event whose _id is already blacklisted, before deduplication,
    // so a blacklisted event cannot merge into a clean duplicate.
    const blacklistedDocs = await collection
      .find({ blacklist: { $ne: null } }, { projection: { _id: 1 } })
      .toArray();
    const blacklistedIds = new Set(
      blacklistedDocs.map((doc) => doc._id),
    );
    if (blacklistedIds.size > 0) {
      const before = allEvents.length;
      allEvents = allEvents.filter((event) => !blacklistedIds.has(event._id));
      console.log(
        `Blacklist skipped ${before - allEvents.length} events (${allEvents.length} remaining)`,
      );
    }

    for (const event of allEvents) {
      event.location.city = generalizeCity(event.location.city) || undefined;
    }

    const uniqueEvents = deduplicate(allEvents);
    console.log(
      `Dedup: ${allEvents.length} -> ${uniqueEvents.length} unique events`,
    );

    // Delete events that have already ended. Use endDateTime when present,
    // otherwise startDateTime, so an event that started yesterday but ends
    // today is not removed early.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const pastMain = await collection.deleteMany({
      $expr: {
        $lt: [{ $ifNull: ["$endDateTime", "$startDateTime"] }, today],
      },
    });
    console.log(
      `Cleaned up ${pastMain.deletedCount} past events from municipal_events`,
    );

    if (uniqueEvents.length === 0) {
      return {
        totalFetched: allEvents.length,
        totalUnique: 0,
        inserted: 0,
        modified: 0,
        sourceResults,
      };
    }

    // Two entries with the same _id in one unordered batch can race each
    // other on upsert and raise a duplicate key error. Keep one per _id.
    const seenIds = new Set<string>();
    const writeEvents = uniqueEvents.filter((event) => {
      if (seenIds.has(event._id)) return false;
      seenIds.add(event._id);
      return true;
    });
    if (writeEvents.length !== uniqueEvents.length) {
      console.log(
        `Skipped ${uniqueEvents.length - writeEvents.length} duplicate _ids before writing`,
      );
    }

    const bulkOps = writeEvents.map((event) => ({
      updateOne: {
        filter: {
          _id: event._id,
          // Never update a moderator-uploaded event. If this filter does not
          // match, the upsert insert fails on the duplicate _id and is
          // reported as a write error below, without stopping the batch.
          $or: [
            { reporter: "ingestion" },
            { reporter: { $exists: false } },
          ],
        },
        update: {
          $set: event,
          $setOnInsert: {
            reporter: "ingestion",
            verified: false,
            blacklist: null,
          },
        },
        upsert: true,
      },
    }));

    let mainResult;
    try {
      mainResult = await collection.bulkWrite(bulkOps, {
        ordered: false,
      });
    } catch (err) {
      if (err instanceof MongoBulkWriteError) {
        // Some writes failed (a moderator-owned event, or a duplicate _id
        // that slipped through). The rest were still applied.
        mainResult = err.result;
        const writeErrors = err.writeErrors;
        const failed = Array.isArray(writeErrors)
          ? writeErrors.length
          : writeErrors
            ? 1
            : 0;
        console.warn(
          `Skipped ${failed} writes (moderator-owned events or duplicate _ids); the rest were saved.`,
        );
      } else {
        throw err;
      }
    }

    console.log(
      `municipal_events: ${mainResult.upsertedCount} inserted, ${mainResult.modifiedCount} updated`,
    );

    return {
      totalFetched: allEvents.length,
      totalUnique: uniqueEvents.length,
      inserted: mainResult.upsertedCount,
      modified: mainResult.modifiedCount,
      sourceResults,
    };
  } finally {
    await client.close();
  }
}
