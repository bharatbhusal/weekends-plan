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

interface DayEventsDrawerProps {
  selection: { date: Date; events: NormalizedEvent[] } | null;
  onOpenChange: (open: boolean) => void;
  watchedIds: string[];
  canModerate?: boolean;
  onToggleWatch: (id: string) => void;
  onBlacklist: (id: string) => void;
  onVerify: (id: string) => void;
}

export function DayEventsDrawer({
  selection,
  onOpenChange,
  watchedIds,
  canModerate,
  onToggleWatch,
  onBlacklist,
  onVerify,
}: DayEventsDrawerProps) {
  return (
    <Drawer open={!!selection} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center overflow-y-auto px-6 py-4">
          <DrawerHeader className="px-0">
            <DrawerTitle className="text-xl">
              Events on{" "}
              {selection
                ? new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "full",
                  }).format(selection.date)
                : ""}
            </DrawerTitle>
            <DrawerDescription className="px-0">
              Tap any event to view details or register.
            </DrawerDescription>
          </DrawerHeader>

          {selection && (
            <div className="py-4">
              <EventList
                events={selection.events}
                watchedIds={watchedIds}
                onToggleWatch={onToggleWatch}
                canModerate={canModerate}
                onBlacklist={onBlacklist}
                onVerify={onVerify}
              />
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
