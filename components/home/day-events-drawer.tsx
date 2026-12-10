"use client";

import { NormalizedEvent } from "@/types/event";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { EventList } from "@/components/event-list";
import { isEventOnDay } from "@/lib/date-utils";

interface DayEventsDrawerProps {
  date: Date | null;
  events: NormalizedEvent[];
  onOpenChange: (open: boolean) => void;
  watchedIds: string[];
  canModerate?: boolean;
  onToggleWatch: (id: string) => void;
  onBlacklist: (id: string) => void;
  onVerify: (id: string) => void;
}

export function DayEventsDrawer({
  date,
  events,
  onOpenChange,
  watchedIds,
  canModerate,
  onToggleWatch,
  onBlacklist,
  onVerify,
}: DayEventsDrawerProps) {
  // Derive from the live event list so verify/blacklist updates show at once.
  const dayEvents = date
    ? events.filter((event) => isEventOnDay(event, date))
    : [];

  return (
    <Drawer open={!!date} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center overflow-y-auto px-6 py-4">
          <DrawerHeader className="px-0">
            <DrawerTitle className="text-xl">
              Events on{" "}
              {date
                ? new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "full",
                  }).format(date)
                : ""}
            </DrawerTitle>
            <DrawerDescription className="px-0">
              Tap any event to view details or register.
            </DrawerDescription>
          </DrawerHeader>

          {date && (
            <div className="w-full py-4">
              {dayEvents.length > 0 ? (
                <EventList
                  events={dayEvents}
                  watchedIds={watchedIds}
                  onToggleWatch={onToggleWatch}
                  canModerate={canModerate}
                  onBlacklist={onBlacklist}
                  onVerify={onVerify}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  No events on this day.
                </p>
              )}
            </div>
          )}

          <DrawerFooter className="mt-4 px-0">
            <DrawerClose asChild>
              <Button variant="outline" className="w-full">
                Close
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
