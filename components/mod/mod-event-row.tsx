import Link from "next/link";
import { NormalizedEvent } from "@/types/event";
import { formatDateRange } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { EventModerationButtons } from "./event-moderation-buttons";

interface ModEventRowProps {
  event: NormalizedEvent;
  reporterName?: string;
  meta?: React.ReactNode;
  allowVerify?: boolean;
  allowBlacklist?: boolean;
}

export function ModEventRow({
  event,
  reporterName,
  meta,
  allowVerify = true,
  allowBlacklist = true,
}: ModEventRowProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Link
            href={event.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 break-words font-medium hover:underline"
          >
            {event.title}
          </Link>
          <p className="break-words text-sm tabular-nums text-muted-foreground">
            {formatDateRange(event.startDateTime, event.endDateTime)}
          </p>
          {event.location.city && (
            <p className="break-words text-sm text-muted-foreground">
              {event.location.city}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
            <span className="capitalize">{event.sourceName}</span>
            {event.verified && <Badge variant="success">Verified</Badge>}
            {event.blacklist && <Badge variant="destructive">Blacklisted</Badge>}
            {reporterName && <span>by {reporterName}</span>}
          </div>
          {meta}
        </div>
        <div className="sm:shrink-0">
          <EventModerationButtons
            eventId={event._id}
            verified={!!event.verified}
            blacklisted={!!event.blacklist}
            allowVerify={allowVerify}
            allowBlacklist={allowBlacklist}
          />
        </div>
      </div>
    </div>
  );
}
