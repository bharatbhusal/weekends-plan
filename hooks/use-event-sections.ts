"use client";

import { useMemo } from "react";
import { NormalizedEvent } from "@/types/event";
import { getWeekendRange } from "@/lib/date-utils";
import {
  EventFiltersState,
  buildPages,
  buildSections,
  byVerifiedThenStart,
  filterEvents,
} from "@/lib/event-sections";

interface UseEventSectionsArgs {
  events: NormalizedEvent[];
  filters: EventFiltersState;
  hiddenIds: string[];
  verifiedOverrides: Record<string, boolean>;
  watchedIds: string[];
}

/** Derives filtered events, the weekend slice, and paginated sections. */
export function useEventSections({
  events,
  filters,
  hiddenIds,
  verifiedOverrides,
  watchedIds,
}: UseEventSectionsArgs) {
  const filteredEvents = useMemo(
    () =>
      filterEvents(events, filters, hiddenIds, verifiedOverrides).sort(
        byVerifiedThenStart,
      ),
    [events, filters, hiddenIds, verifiedOverrides],
  );

  const watchedEvents = useMemo(
    () => filteredEvents.filter((event) => watchedIds.includes(event._id)),
    [filteredEvents, watchedIds],
  );

  const weekendEvents = useMemo(() => {
    const { start, end } = getWeekendRange(new Date());
    return filteredEvents.filter((event) => {
      const eventStart = new Date(event.startDateTime);
      return eventStart >= start && eventStart <= end;
    });
  }, [filteredEvents]);

  const sections = useMemo(
    () => buildSections(filteredEvents, watchedEvents),
    [filteredEvents, watchedEvents],
  );

  const pages = useMemo(() => buildPages(sections), [sections]);

  return { filteredEvents, watchedEvents, weekendEvents, sections, pages };
}
