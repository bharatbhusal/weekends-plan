import { NormalizedEvent } from "@/types/event";
import { generalizeCity } from "@/lib/city-aliases";
import {
  getSection,
  isStaticSection,
  SECTION_ORDER,
} from "@/lib/date-utils";

export interface EventFiltersState {
  cities: string[];
  eventType: "in-person" | "online" | "";
}

export interface EventSectionGroup {
  label: string;
  key: string;
  events: NormalizedEvent[];
}

export interface EventPage {
  label: string;
  key: string;
  sections: EventSectionGroup[];
}

function sectionOf(event: NormalizedEvent, now: Date) {
  return getSection(
    new Date(event.startDateTime),
    now,
    event.endDateTime ? new Date(event.endDateTime) : undefined,
  );
}

/** Apply filters and local moderation overrides to the server-provided events. */
export function filterEvents(
  events: NormalizedEvent[],
  filters: EventFiltersState,
  hiddenIds: string[],
  verifiedOverrides: Record<string, boolean>,
): NormalizedEvent[] {
  return events
    .filter((event) => !hiddenIds.includes(event._id))
    .map((event) =>
      verifiedOverrides[event._id] !== undefined
        ? { ...event, verified: verifiedOverrides[event._id] }
        : event,
    )
    .filter((event) => {
      if (
        filters.cities.length > 0 &&
        !filters.cities.includes(generalizeCity(event.location.city) || "")
      ) {
        return false;
      }

      if (filters.eventType === "in-person" && event.eventType === "online") {
        return false;
      }
      if (filters.eventType === "online" && event.eventType !== "online") {
        return false;
      }

      return true;
    });
}

/** Verified events first, then chronological so what's happening now leads. */
export function byVerifiedThenStart(
  a: NormalizedEvent,
  b: NormalizedEvent,
): number {
  const verifiedDiff = Number(!!b.verified) - Number(!!a.verified);
  if (verifiedDiff !== 0) return verifiedDiff;
  return (
    new Date(a.startDateTime).getTime() -
    new Date(b.startDateTime).getTime()
  );
}

/** Group events into dated sections, watchlist first. */
export function buildSections(
  filteredEvents: NormalizedEvent[],
  watchedEvents: NormalizedEvent[],
): EventSectionGroup[] {
  const now = new Date();
  const map = new Map<string, NormalizedEvent[]>();
  const staticKeys: string[] = [];

  for (const event of [...filteredEvents].sort(byVerifiedThenStart)) {
    const section = sectionOf(event, now);
    let list = map.get(section.key);
    if (!list) {
      list = [];
      map.set(section.key, list);
      if (isStaticSection(section.key)) staticKeys.push(section.key);
    }
    list.push(event);
  }

  const ordered: EventSectionGroup[] = [];

  if (watchedEvents.length > 0) {
    ordered.push({
      label: "Watchlist",
      key: "watch",
      events: [...watchedEvents].sort(byVerifiedThenStart),
    });
  }

  for (const key of SECTION_ORDER) {
    const events = map.get(key);
    if (events) {
      ordered.push({
        label: sectionOf(events[0], now).label,
        key,
        events,
      });
    }
  }

  const seenStatic = new Set(staticKeys);
  for (const [key, events] of map) {
    if (!seenStatic.has(key)) {
      ordered.push({
        label: sectionOf(events[0], now).label,
        key,
        events,
      });
    }
  }

  return ordered;
}

/** Fold sections into pages: Upcoming, This Month, then one page per month. */
export function buildPages(sections: EventSectionGroup[]): EventPage[] {
  const pages: EventPage[] = [];
  const upcomingSections: EventSectionGroup[] = [];
  const thisMonthSection: EventSectionGroup[] = [];
  const monthSections = new Map<string, EventSectionGroup[]>();

  const upcomingKeys = new Set([
    "watch",
    "live",
    "today",
    "tomorrow",
    "this-weekend",
    "this-week",
  ]);

  for (const section of sections) {
    if (upcomingKeys.has(section.key)) {
      upcomingSections.push(section);
    } else if (section.key === "this-month") {
      thisMonthSection.push(section);
    } else {
      const list = monthSections.get(section.key) ?? [];
      list.push(section);
      monthSections.set(section.key, list);
    }
  }

  if (upcomingSections.length > 0) {
    pages.push({ label: "Upcoming", key: "upcoming", sections: upcomingSections });
  }
  if (thisMonthSection.length > 0) {
    pages.push({ label: "This Month", key: "this-month", sections: thisMonthSection });
  }
  for (const [key, sections] of monthSections) {
    pages.push({ label: sections[0]?.label || key, key, sections });
  }

  return pages;
}
