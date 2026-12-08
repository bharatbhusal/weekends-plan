import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/authz";
import { getUserMapByIds } from "@/lib/users";
import { ModAction, ModLog } from "@/types/moderation";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

const ACTION_VARIANT: Record<
  ModAction,
  "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
> = {
  upload: "default",
  verify: "success",
  unverify: "outline",
  blacklist: "destructive",
  unblacklist: "outline",
  promote: "success",
  demote: "warning",
};

export default async function LogsPage() {
  const current = await getSessionUser();
  const db = await connectToDatabase();
  const logs = await db
    .collection<ModLog>("mod_logs")
    .find()
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();

  const users = await getUserMapByIds(
    db,
    [...new Set(logs.map((log) => log.actorId))],
  );
  const isAdmin = current?.role === "admin";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Moderation logs</h1>
        <p className="text-muted-foreground">
          {isAdmin
            ? "Every moderator action, newest first."
            : "Every moderator action, newest first. Fellow moderators are masked."}
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          No moderation actions yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {logs.map((log) => {
            const actor = users.get(log.actorId);
            const isSelf = log.actorId === current?.id;
            const showIdentity = isAdmin || isSelf;
            return (
              <li
                key={log._id.toString()}
                className="rounded-lg border border-border bg-card p-4"
              >
                <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={ACTION_VARIANT[log.action]}>
                      {log.action}
                    </Badge>
                    <span className="text-sm font-medium">
                      {showIdentity
                        ? actor?.name ?? "Unknown user"
                        : "Moderator"}
                    </span>
                    {!showIdentity && actor && (
                      <span className="break-all text-xs text-muted-foreground">
                        {maskEmail(actor.email)}
                      </span>
                    )}
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground sm:ml-auto">
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
                {(log.eventTitle || log.reason) && (
                  <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {log.eventTitle && (
                      <p className="break-words">{log.eventTitle}</p>
                    )}
                    {log.reason && (
                      <p className="break-words">Reason: {log.reason}</p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
