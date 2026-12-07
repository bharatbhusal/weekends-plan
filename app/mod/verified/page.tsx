import { connectToDatabase } from "@/lib/mongodb";
import { NormalizedEvent } from "@/types/event";
import { getUserMapByIds } from "@/lib/users";
import { ModEventRow } from "@/components/mod/mod-event-row";

export const dynamic = "force-dynamic";

export default async function VerifiedPage() {
  const db = await connectToDatabase();
  const events = await db
    .collection<NormalizedEvent>("municipal_events")
    .find({ verified: true })
    .sort({ startDateTime: 1 })
    .toArray();

  const reporterIds = events
    .map((event) => event.reporter)
    .filter((id): id is string => !!id && id !== "ingestion");
  const users = await getUserMapByIds(db, [...new Set(reporterIds)]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Verified events</h1>
        <p className="text-muted-foreground">
          Events a moderator has reviewed and confirmed.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          No verified events yet.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <ModEventRow
              key={event._id}
              event={event}
              allowBlacklist={false}
              reporterName={
                event.reporter && event.reporter !== "ingestion"
                  ? users.get(event.reporter)?.name
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
