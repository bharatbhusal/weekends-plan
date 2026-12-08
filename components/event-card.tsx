import Link from "next/link";
import { NormalizedEvent } from "@/types/event";
import { Badge } from "@/components/ui/badge";
import { AddToCalendar } from "@/components/add-to-calendar";
import { FaCalendar, FaMapPin, FaStar, FaCheckCircle, FaBan } from "react-icons/fa";
import { FaArrowUpRightFromSquare } from "react-icons/fa6";
import { formatDateRange, timeUntilEvent, cn } from "@/lib/utils";
import { marked } from "marked";
import Image from "next/image";
import { getSourceStyle } from "@/config/sources";

interface EventCardProps {
  event: NormalizedEvent;
  variant?: "box" | "line" | "default" | "compact" | "featured";
  isWatched?: boolean;
  onToggleWatch?: (id: string) => void;
  canModerate?: boolean;
  onBlacklist?: (id: string) => void;
  onVerify?: (id: string) => void;
}

function VerifiedBadge() {
  return (
    <Badge className="border-success/30 bg-success/20 text-success">
      <FaCheckCircle className="mr-1 h-3 w-3" />
      Verified
    </Badge>
  );
}

function ModerationButtons({
  event,
  canModerate,
  onBlacklist,
  onVerify,
}: {
  event: NormalizedEvent;
  canModerate?: boolean;
  onBlacklist?: (id: string) => void;
  onVerify?: (id: string) => void;
}) {
  if (!canModerate) return null;
  return (
    <>
      {onVerify && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onVerify(event._id);
          }}
          aria-label={event.verified ? "Unverify event" : "Verify event"}
          title={event.verified ? "Unverify event" : "Verify event"}
          className={cn(
            "cursor-pointer rounded-full border bg-background/80 p-2.5 shadow-sm backdrop-blur transition-colors active:bg-accent",
            event.verified
              ? "border-success/30 text-success"
              : "text-muted-foreground",
          )}
        >
          <FaCheckCircle className="h-4 w-4" />
        </button>
      )}
      {onBlacklist && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onBlacklist(event._id);
          }}
          aria-label="Blacklist event"
          title="Blacklist event"
          className="cursor-pointer rounded-full border bg-background/80 p-2.5 text-muted-foreground shadow-sm backdrop-blur transition-colors active:bg-accent"
        >
          <FaBan className="h-4 w-4" />
        </button>
      )}
    </>
  );
}

function TimeBadge({ start, end }: { start: Date; end?: Date }) {
  const { label, isLive } = timeUntilEvent(start, end);
  if (!label && !isLive) return null;

  if (isLive) {
    return (
      <Badge className="animate-blink border-destructive/30 bg-destructive/20 text-destructive">
        <span className="mr-1 h-1.5 w-1.5 rounded-full bg-destructive" />
        Live
      </Badge>
    );
  }

  return <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">{label}</Badge>;
}

function renderMarkdown(text: string): string {
  try {
    return marked.parse(text, { async: false }) as string;
  } catch {
    return text;
  }
}

export function EventCard({
  event,
  variant = "box",
  isWatched = false,
  onToggleWatch,
  canModerate,
  onBlacklist,
  onVerify,
}: EventCardProps) {
  const isLine = variant === "line" || variant === "compact";
  const now = new Date();
  const start = new Date(event.startDateTime);
  const end = event.endDateTime ? new Date(event.endDateTime) : null;
  const isLive = end ? now >= start && now <= end : false;

  if (isLine) {
    return (
      <div className="group flex gap-4 rounded-lg bg-card p-4 shadow-sm transition-all hover:shadow-md select-none relative cursor-pointer">
        <div onClick={() => window.open(event.originalUrl, "_blank")} className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="outline" className={getSourceStyle(event.sourceName).badgeClass}>
              {getSourceStyle(event.sourceName).label}
            </Badge>
            {event.verified && <VerifiedBadge />}
            <TimeBadge start={event.startDateTime} end={event.endDateTime} />
          </div>
          <h3 className="font-semibold leading-snug truncate">{event.title}</h3>
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted-foreground">
            <span className="truncate">
              {formatDateRange(event.startDateTime, event.endDateTime)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
            {event.eventType === "online" ? (
              <span className="truncate">Online</span>
            ) : (
              <>
                <FaMapPin className="h-3 w-3 shrink-0 opacity-70" />
                <span className="truncate">
                  {event.location.address || event.location.city || event.location.name}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 self-start shrink-0 ml-auto">
          {onToggleWatch && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleWatch(event._id);
              }}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border bg-background/80 p-2.5 shadow-sm backdrop-blur transition-colors active:bg-accent",
                isWatched
                  ? "border-warning/30 bg-warning/10 text-warning"
                  : "text-muted-foreground hover:text-primary",
              )}
              title={isWatched ? "Remove from watchlist" : "Watch event"}
              aria-label={isWatched ? "Remove from watchlist" : "Watch event"}
            >
              <FaStar className={cn("h-4 w-4", isWatched && "fill-warning")} />
            </button>
          )}
          <ModerationButtons
            event={event}
            canModerate={canModerate}
            onBlacklist={onBlacklist}
            onVerify={onVerify}
          />
          <AddToCalendar event={event} />
        </div>
      </div>
    );
  }

  const style = getSourceStyle(event.sourceName);

  return (
    <div className="group relative flex flex-col rounded-lg border border-border bg-card shadow-sm transition-all hover:shadow-md overflow-hidden animate-fade-in cursor-pointer">
      {onToggleWatch && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleWatch(event._id);
          }}
          className={cn(
            "absolute right-3 top-3 z-10 rounded-full border bg-background/80 p-2.5 shadow-sm backdrop-blur transition-colors active:bg-accent",
            isWatched
              ? "border-warning/30 bg-warning/10 text-warning"
              : "text-muted-foreground hover:text-primary",
          )}
          title={isWatched ? "Remove from watchlist" : "Watch event"}
          aria-label={isWatched ? "Remove from watchlist" : "Watch event"}
        >
          <FaStar className={cn("h-4 w-4", isWatched && "fill-warning")} />
        </button>
      )}

      {event.imageUrl ? (
        <div className="relative aspect-[16/9] overflow-hidden">
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform hover:scale-105 ease-&lsqb;cubic-bezier(0.4,0,0.2,1)&rsqb;"
            loading="lazy"
          />
        </div>
      ) : (
        <div
          className={`aspect-[16/9] bg-gradient-to-br ${style.gradient} flex items-center justify-center`}
        >
          <span className="text-4xl font-bold text-muted-foreground/30">{style.initial}</span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="outline" className={style.badgeClass}>
            {style.label}
          </Badge>
          {event.verified && <VerifiedBadge />}
          <TimeBadge start={event.startDateTime} end={event.endDateTime} />
        </div>

        <h3 className="text-lg font-bold leading-snug line-clamp-2 group-hover:text-primary transition-colors">
          {event.title}
        </h3>

        <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
          <FaCalendar className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {formatDateRange(event.startDateTime, event.endDateTime)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 mt-1 text-sm text-muted-foreground">
          {event.eventType === "online" ? (
            <span className="truncate">Online</span>
          ) : (
            <>
              <FaMapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {event.location.address || event.location.name || event.location.city}
              </span>
            </>
          )}
        </div>

        {event.description && (
          <div
            className="mt-3 text-sm text-muted-foreground line-clamp-3 flex-1 [&_a]:text-primary [&_a]:underline [&_p]:my-0.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4"
            dangerouslySetInnerHTML={{
              __html: renderMarkdown(event.description),
            }}
          />
        )}

        <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
          {event.location.city && (
            <Badge variant="outline" className="text-xs">
              {event.location.city}
            </Badge>
          )}
          <div className="ml-auto flex items-center gap-1">
            <ModerationButtons
              event={event}
              canModerate={canModerate}
              onBlacklist={onBlacklist}
              onVerify={onVerify}
            />
            <AddToCalendar event={event} />
            <Link
              href={event.originalUrl}
              target="_blank"
              title="View"
              className="shrink-0 cursor-pointer rounded-full border bg-background/80 p-2.5 text-muted-foreground shadow-sm backdrop-blur transition-colors active:bg-accent hover:text-primary"
            >
              <FaArrowUpRightFromSquare className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
