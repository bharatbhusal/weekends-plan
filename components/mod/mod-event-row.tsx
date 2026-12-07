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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link
            href={event.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 font-medium hover:underline"
          >
            {event.title}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDateRange(event.startDateTime, event.endDateTime)}
            {event.location.city ? ` · ${event.location.city}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="capitalize">{event.sourceName}</span>
            {event.verified && <Badge variant="secondary">Verified</Badge>}
            {event.blacklist && <Badge variant="destructive">Blacklisted</Badge>}
            {reporterName && <span>by {reporterName}</span>}
          </div>
          {meta}
        </div>
        <EventModerationButtons
          eventId={event._id}
          verified={!!event.verified}
          blacklisted={!!event.blacklist}
          allowVerify={allowVerify}
          allowBlacklist={allowBlacklist}
        />
      </div>
    </div>
  );
}
