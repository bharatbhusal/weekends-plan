"use client";

import * as React from "react";
import { DayPicker, DayProps } from "react-day-picker";
import { NormalizedEvent } from "@/types/event";
import { cn } from "@/lib/utils";
import { isSameDay, startOfDay } from "date-fns";

interface CalendarViewProps {
  events: NormalizedEvent[];
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  onSelectEvent: (event: NormalizedEvent) => void;
  onSelectDayEvents: (date: Date, events: NormalizedEvent[]) => void;
}

export function CalendarView({
  events,
  currentMonth,
  onMonthChange,
  onSelectEvent,
  onSelectDayEvents,
}: CalendarViewProps) {
  // Helper to determine if an event occurs on a specific day (checks both start and span to end)
  const isEventOnDay = React.useCallback((event: NormalizedEvent, day: Date) => {
    const eventStart = startOfDay(new Date(event.startDateTime));
    const targetDay = startOfDay(day);

    if (isSameDay(eventStart, targetDay)) {
      return true;
    }

    if (event.endDateTime) {
      const eventEnd = startOfDay(new Date(event.endDateTime));
      return targetDay >= eventStart && targetDay <= eventEnd;
    }

    return false;
  }, []);

  // Custom Day Cell Component
  const CustomDay = React.useCallback(
    ({ date, displayMonth }: DayProps) => {
      const isOutside = date.getMonth() !== displayMonth.getMonth();
      const isToday = isSameDay(date, new Date());

      // Filter events scheduled for this cell's date
      const dayEvents = events.filter((e) => isEventOnDay(e, date));

      const handleCellClick = () => {
        if (dayEvents.length > 0) {
          onSelectDayEvents(date, dayEvents);
        }
      };

      return (
        <div
          onClick={handleCellClick}
          className={cn(
            "w-full h-full min-w-0 p-1.5 flex flex-col justify-between text-left transition-colors select-none overflow-hidden",
            dayEvents.length > 0 ? "cursor-pointer hover:bg-accent/40" : "cursor-default",
            isToday && "bg-accent/20",
            isOutside && "opacity-40 bg-muted/5",
          )}
        >
          <span
            className={cn(
              "text-xs font-semibold px-1 py-0.5 rounded-md inline-block w-fit shrink-0",
              isToday && "bg-primary text-primary-foreground font-bold",
            )}
          >
            {date.getDate()}
          </span>

          {/* Desktop View */}
          <div className="hidden md:flex flex-col gap-1 mt-1.5 w-full min-w-0 overflow-hidden">
            {dayEvents.slice(0, 3).map((event) => (
              <div
                key={event._id}
                title={event.title}
                className="block w-full min-w-0 max-w-full box-border text-[10px] leading-tight text-left text-primary px-1.5 py-0.5 rounded truncate border border-primary/5 font-medium"
              >
                {event.title.slice(0, 10)}...
              </div>
            ))}

            {dayEvents.length > 3 && (
              <div className="block w-full min-w-0 max-w-full box-border text-[9px] leading-none text-left bg-muted text-muted-foreground px-1.5 py-1 rounded font-bold border truncate">
                +{dayEvents.length - 3} more
              </div>
            )}
          </div>

          {/* Mobile View */}
          <div className="flex md:hidden gap-1 mt-1 justify-center flex-wrap w-full min-w-0 max-w-full overflow-hidden py-0.5">
            {dayEvents.slice(0, 3).map((event) => (
              <span
                key={event._id}
                className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 animate-fade-in"
              />
            ))}

            {dayEvents.length > 3 && (
              <span className="text-[8px] leading-none font-bold text-muted-foreground select-none">
                +
              </span>
            )}
          </div>
        </div>
      );
    },
    [events, isEventOnDay, onSelectEvent, onSelectDayEvents],
  );

  return (
    <div className="border border-border rounded-xl bg-card shadow-sm p-4 overflow-x-auto">
      <DayPicker
        mode="single"
        month={currentMonth}
        onMonthChange={onMonthChange}
        disableNavigation
        classNames={{
          table: "w-full",
          caption: "hidden",
          head_row: "flex w-full gap-1",
          head_cell:
            "text-muted-foreground rounded-md w-[14.28%] font-medium text-xs text-center py-2 bg-muted/20 border-b border-border",
          row: "flex w-full",
          cell: "w-full",
        }}
        components={{
          Day: CustomDay,
        }}
      />
    </div>
  );
}
