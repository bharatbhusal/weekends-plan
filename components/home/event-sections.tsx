"use client";

import { EventGrid } from "@/components/event-grid";
import { EventSectionGroup } from "@/lib/event-sections";

interface EventSectionsProps {
  sections: EventSectionGroup[];
  watchedIds: string[];
  canModerate?: boolean;
  onToggleWatch: (id: string) => void;
  onBlacklist: (id: string) => void;
  onVerify: (id: string) => void;
}

export function EventSections({
  sections,
  watchedIds,
  canModerate,
  onToggleWatch,
  onBlacklist,
  onVerify,
}: EventSectionsProps) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.key} className="animate-fade-in">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {section.events.length}
            </span>
            {section.label}
          </h2>
          <EventGrid
            events={section.events}
            watchedIds={watchedIds}
            onToggleWatch={onToggleWatch}
            canModerate={canModerate}
            onBlacklist={onBlacklist}
            onVerify={onVerify}
          />
        </section>
      ))}
    </>
  );
}
