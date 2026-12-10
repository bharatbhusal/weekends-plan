"use client";

import { useEffect, useState } from "react";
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
  const [verified, setVerified] = useState(!!event.verified);
  const [blacklisted, setBlacklisted] = useState(!!event.blacklist);

  // Re-sync when the server sends fresh data (e.g. after router.refresh()).
  useEffect(() => {
    setVerified(!!event.verified);
  }, [event._id, event.verified]);

  useEffect(() => {
    setBlacklisted(!!event.blacklist);
  }, [event._id, event.blacklist]);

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
            {verified && <Badge variant="success">Verified</Badge>}
            {blacklisted && <Badge variant="destructive">Blacklisted</Badge>}
            {reporterName && <span>by {reporterName}</span>}
          </div>
          {meta}
        </div>
        <div className="sm:shrink-0">
          <EventModerationButtons
            eventId={event._id}
            verified={verified}
            blacklisted={blacklisted}
            allowVerify={allowVerify}
            allowBlacklist={allowBlacklist}
            onVerifiedChange={setVerified}
            onBlacklistChange={setBlacklisted}
          />
        </div>
      </div>
    </div>
  );
}
