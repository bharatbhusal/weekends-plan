import { connectToDatabase } from "@/lib/mongodb";
import { createIngester } from "@/services/ingestion/registry";
import { resolveSourceFromUrl } from "@/lib/source-url";
import { sourceConfigs } from "@/config/sources";
import { generalizeCity } from "@/lib/city-aliases";
import { logModAction } from "@/lib/mod-logs";
import { NormalizedEvent } from "@/types/event";

export type UploadErrorCode =
  | "INVALID_URL"
  | "UNSUPPORTED_UPLOAD"
  | "EVENT_NOT_FOUND"
  | "ALREADY_EXISTS"
  | "FETCH_FAILED";

export class UploadError extends Error {
  constructor(
    public readonly code: UploadErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "UploadError";
  }
}

export function uploadErrorStatus(code: UploadErrorCode): number {
  switch (code) {
    case "INVALID_URL":
    case "UNSUPPORTED_UPLOAD":
      return 400;
    case "EVENT_NOT_FOUND":
      return 404;
    case "ALREADY_EXISTS":
      return 409;
    case "FETCH_FAILED":
    default:
      return 502;
  }
}

function normalizeUrl(value: string): string {
  try {
    const url = new URL(value.trim());
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return value.trim();
  }
}

/**
 * Fetches the event behind a URL, normalizes it and checks for duplicates.
 * Only the client for the URL's source is instantiated.
 */
export async function resolveEventUpload(
  rawUrl: string,
): Promise<NormalizedEvent> {
  const sourceId = resolveSourceFromUrl(rawUrl);
  if (!sourceId) {
    throw new UploadError("INVALID_URL", "Paste a supported event URL.");
  }

  const source = sourceConfigs.find((config) => config.id === sourceId);
  if (!source?.supportsUpload) {
    throw new UploadError(
      "UNSUPPORTED_UPLOAD",
      "Uploads from this source are not supported.",
    );
  }

  const ingester = createIngester(sourceId);
  if (!ingester?.fetchOne) {
    throw new UploadError(
      "UNSUPPORTED_UPLOAD",
      `Uploads from ${sourceId} are not supported yet.`,
    );
  }

  let event: NormalizedEvent;
  try {
    event = await ingester.fetchOne(rawUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/not found/i.test(message)) {
      throw new UploadError("EVENT_NOT_FOUND", message);
    }
    throw new UploadError("FETCH_FAILED", message);
  }

  event.location.city = generalizeCity(event.location.city) || undefined;
  event.originalUrl = event.originalUrl || normalizeUrl(rawUrl);

  const db = await connectToDatabase();
  const collection = db.collection<NormalizedEvent>("municipal_events");
  const existing = await collection.findOne({
    $or: [
      { _id: event._id },
      {
        originalUrl: {
          $in: [event.originalUrl, normalizeUrl(rawUrl)],
        },
      },
    ],
  });
  if (existing) {
    throw new UploadError(
      "ALREADY_EXISTS",
      `"${existing.title}" is already in the list.`,
    );
  }

  return event;
}

export async function uploadEvent(
  rawUrl: string,
  moderatorId: string,
): Promise<NormalizedEvent> {
  const event = await resolveEventUpload(rawUrl);
  const db = await connectToDatabase();
  const collection = db.collection<NormalizedEvent>("municipal_events");

  const doc: NormalizedEvent = {
    ...event,
    reporter: moderatorId,
    verified: false,
    blacklist: null,
    updatedAt: new Date(),
  };

  try {
    await collection.insertOne(doc);
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      (err as { code?: number }).code === 11000
    ) {
      throw new UploadError("ALREADY_EXISTS", "This event is already in the list.");
    }
    throw err;
  }

  await logModAction(db, {
    actorId: moderatorId,
    action: "upload",
    eventId: doc._id,
    eventTitle: doc.title,
  });

  return doc;
}
