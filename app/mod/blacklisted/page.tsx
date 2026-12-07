import { connectToDatabase } from "@/lib/mongodb";
import { NormalizedEvent } from "@/types/event";
import { getUserMapByIds } from "@/lib/users";
import { ModEventRow } from "@/components/mod/mod-event-row";

export const dynamic = "force-dynamic";

export default async function BlacklistedPage() {
  const db = await connectToDatabase();
  const events = await db
    .collection<NormalizedEvent>("municipal_events")
    .find({ blacklist: { $ne: null } })
    .sort({ "blacklist.blacklistedAt": -1 })
    .toArray();

  const blacklisterIds = events
    .map((event) => event.blacklist?.blacklistedBy)
    .filter((id): id is string => !!id);
  const users = await getUserMapByIds(db, [...new Set(blacklisterIds)]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Blacklisted events
        </h1>
        <p className="text-muted-foreground">
          Hidden from the public list until unblacklisted.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          No blacklisted events.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const blacklist = event.blacklist;
            const user = blacklist
              ? users.get(blacklist.blacklistedBy)
              : undefined;
            return (
              <ModEventRow
                key={event._id}
                event={event}
                allowVerify={false}
                meta={
                  <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <p>
                      Blacklisted{" "}
                      {blacklist
                        ? new Date(blacklist.blacklistedAt).toLocaleString(
                            "en-IN",
                          )
                        : ""}
                      {user ? ` by ${user.name}` : ""}
                    </p>
                    {blacklist?.reason && <p>Reason: {blacklist.reason}</p>}
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
