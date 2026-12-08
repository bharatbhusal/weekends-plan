"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { NormalizedEvent } from "@/types/event";
import { EventFilters } from "@/components/event-filters";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { UploadDialog } from "@/components/mod/upload-dialog";
import { HomeHeader } from "@/components/home/home-header";
import { EventSections } from "@/components/home/event-sections";
import { CalendarPanel } from "@/components/home/calendar-panel";
import {
  CalendarPagination,
  GridPagination,
} from "@/components/home/pagination-controls";
import { DayEventsDrawer } from "@/components/home/day-events-drawer";
import { BlacklistDrawer } from "@/components/home/blacklist-drawer";
import { VerifyDialog } from "@/components/home/verify-dialog";
import { usePreferences } from "@/lib/use-preferences";
import { DEFAULT_PREFERENCES, toFilters } from "@/types/preferences";
import { isModerator, UserRole } from "@/types/user";
import { useWatchedEvents } from "@/hooks/use-watched-events";
import { useCalendarMonth } from "@/hooks/use-calendar-month";
import { useEventSections } from "@/hooks/use-event-sections";

interface HomePageClientProps {
  initialEvents: NormalizedEvent[];
  initialSources: string[];
  initialCities: string[];
  title?: string;
  user?: {
    name?: string | null;
    avatar?: string | null;
    role?: UserRole;
  } | null;
}

export function HomePageClient({
  initialEvents,
  initialSources,
  initialCities,
  title = "Weekends Plan",
  user,
}: HomePageClientProps) {
  const { preferences, loaded } = usePreferences();

  const [filters, setFilters] = useState(() =>
    toFilters(DEFAULT_PREFERENCES),
  );
  const [view, setView] = useState<"grid" | "calendar">(
    DEFAULT_PREFERENCES.view,
  );
  const [page, setPage] = useState(0);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [verifiedOverrides, setVerifiedOverrides] = useState<
    Record<string, boolean>
  >({});
  const [blacklistTarget, setBlacklistTarget] =
    useState<NormalizedEvent | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<NormalizedEvent | null>(
    null,
  );
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedDayEvents, setSelectedDayEvents] = useState<{
    date: Date;
    events: NormalizedEvent[];
  } | null>(null);

  const canModerate = isModerator(user?.role);
  const { watchedIds, toggleWatch } = useWatchedEvents(initialEvents);
  const calendar = useCalendarMonth();

  useEffect(() => {
    if (!loaded) return;
    setFilters(toFilters(preferences));
    setView(preferences.view);
  }, [loaded, preferences]);

  const { filteredEvents, weekendEvents, pages } = useEventSections({
    events: initialEvents,
    filters,
    hiddenIds,
    verifiedOverrides,
    watchedIds,
  });

  useEffect(() => {
    if (pages.length > 0 && page >= pages.length) {
      setPage(0);
    }
  }, [pages.length, page]);

  const currentPage = pages[page] || null;

  const visibleEvents = useMemo(() => {
    if (!currentPage) return 0;
    return currentPage.sections.reduce((sum, section) => {
      // Watched events are also counted in their dated section.
      if (section.key === "watch") return sum;
      return sum + section.events.length;
    }, 0);
  }, [currentPage]);

  const calendarEventsCount = useMemo(() => {
    const start = new Date(
      calendar.currentMonth.getFullYear(),
      calendar.currentMonth.getMonth(),
      1,
    );
    const end = new Date(
      calendar.currentMonth.getFullYear(),
      calendar.currentMonth.getMonth() + 1,
      0,
      23,
      59,
      59,
    );
    return filteredEvents.filter((event) => {
      const date = new Date(event.startDateTime);
      return date >= start && date <= end;
    }).length;
  }, [filteredEvents, calendar.currentMonth]);

  const isCalendar = view === "calendar";
  const totalVisible = isCalendar ? calendarEventsCount : visibleEvents;
  const hasNext = page < pages.length - 1;
  const hasPrev = page > 0;

  const handleFiltersChange = useCallback(
    (next: {
      sources: string[];
      cities: string[];
      eventType: "in-person" | "online" | "";
    }) => {
      setFilters(next);
      setPage(0);
    },
    [],
  );

  const findEvent = useCallback(
    (id: string) => initialEvents.find((event) => event._id === id) ?? null,
    [initialEvents],
  );

  const verifiedTargetValue = verifyTarget
    ? (verifiedOverrides[verifyTarget._id] ?? verifyTarget.verified ?? false)
    : false;

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(calendar.currentMonth);

  const moderationProps = {
    watchedIds,
    canModerate,
    onToggleWatch: toggleWatch,
    onBlacklist: (id: string) => setBlacklistTarget(findEvent(id)),
    onVerify: (id: string) => setVerifyTarget(findEvent(id)),
  };

  return (
    <div className="min-h-screen bg-background">
      <HomeHeader title={title} user={user} />

      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <EventFilters
          sources={initialSources}
          cities={initialCities}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          view={view}
          onViewChange={setView}
          canModerate={canModerate}
          onUploadClick={() => setUploadOpen(true)}
        />

        <div className="mt-2">
          {initialEvents.length === 0 ? (
            <LoadingSkeleton
              view={view === "calendar" ? "grid" : view}
              count={8}
            />
          ) : !isCalendar && (!currentPage || totalVisible === 0) ? (
            <EmptyState
              title="No matching events"
              description="Try changing your filters."
              actionLabel="Clear filters"
              onAction={() => {
                setFilters(toFilters(DEFAULT_PREFERENCES));
                setPage(0);
              }}
            />
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-end">
                {isCalendar ? (
                  <CalendarPagination
                    label={monthLabel}
                    canGoPrev={!calendar.isCurrentOrPastMonth}
                    onPrev={calendar.goToPrevMonth}
                    onNext={calendar.goToNextMonth}
                  />
                ) : (
                  pages.length > 1 &&
                  currentPage && (
                    <GridPagination
                      label={currentPage.label}
                      hasPrev={hasPrev}
                      hasNext={hasNext}
                      onPrev={() => setPage((p) => Math.max(0, p - 1))}
                      onNext={() =>
                        setPage((p) => Math.min(pages.length - 1, p + 1))
                      }
                    />
                  )
                )}
              </div>

              {isCalendar ? (
                <CalendarPanel
                  events={filteredEvents}
                  weekendEvents={weekendEvents}
                  currentMonth={calendar.currentMonth}
                  onMonthChange={calendar.setCurrentMonth}
                  onSelectDayEvents={(date, events) =>
                    setSelectedDayEvents({ date, events })
                  }
                  {...moderationProps}
                />
              ) : (
                currentPage && (
                  <EventSections
                    sections={currentPage.sections}
                    {...moderationProps}
                  />
                )
              )}
            </div>
          )}
        </div>
      </main>

      <DayEventsDrawer
        selection={selectedDayEvents}
        onOpenChange={(open) => {
          if (!open) setSelectedDayEvents(null);
        }}
        {...moderationProps}
      />

      <BlacklistDrawer
        target={blacklistTarget}
        onOpenChange={(open) => {
          if (!open) setBlacklistTarget(null);
        }}
        onBlacklisted={(id) => setHiddenIds((prev) => [...prev, id])}
      />

      <VerifyDialog
        target={verifyTarget}
        verified={verifiedTargetValue}
        onOpenChange={(open) => {
          if (!open) setVerifyTarget(null);
        }}
        onVerified={(id, verified) =>
          setVerifiedOverrides((prev) => ({ ...prev, [id]: verified }))
        }
      />

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
}
