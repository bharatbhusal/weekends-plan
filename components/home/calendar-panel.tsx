"use client";

import { NormalizedEvent } from "@/types/event";
import { CalendarView } from "@/components/calendar-view";
import { EventGrid } from "@/components/event-grid";

interface CalendarPanelProps {
  events: NormalizedEvent[];
  weekendEvents: NormalizedEvent[];
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  onSelectDayEvents: (date: Date, events: NormalizedEvent[]) => void;
  watchedIds: string[];
  canModerate?: boolean;
  onToggleWatch: (id: string) => void;
  onBlacklist: (id: string) => void;
  onVerify: (id: string) => void;
}

export function CalendarPanel({
  events,
  weekendEvents,
  currentMonth,
  onMonthChange,
  onSelectDayEvents,
  watchedIds,
  canModerate,
  onToggleWatch,
  onBlacklist,
  onVerify,
}: CalendarPanelProps) {
  return (
    <>
      <CalendarView
        events={events}
        currentMonth={currentMonth}
        onMonthChange={onMonthChange}
        onSelectDayEvents={onSelectDayEvents}
      />

      {weekendEvents.length > 0 && (
        <section className="mt-4 animate-fade-in">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {weekendEvents.length}
            </span>
            This Weekend
          </h2>
          <EventGrid
            events={weekendEvents}
            watchedIds={watchedIds}
            onToggleWatch={onToggleWatch}
            canModerate={canModerate}
            onBlacklist={onBlacklist}
            onVerify={onVerify}
          />
        </section>
      )}
    </>
  );
}
