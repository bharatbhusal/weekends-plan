"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { NormalizedEvent } from "@/types/event";
import { EventGrid } from "@/components/event-grid";
import { EventFilters } from "@/components/event-filters";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { UserAvatar } from "@/components/user-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UploadDialog } from "@/components/mod/upload-dialog";
import { usePreferences } from "@/lib/use-preferences";
import { DEFAULT_PREFERENCES, toFilters } from "@/types/preferences";
import { isModerator, UserRole } from "@/types/user";
import { Button } from "@/components/ui/button";
import { FaChevronLeft, FaChevronRight, FaThLarge, FaCalendar } from "react-icons/fa";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { generalizeCity } from "@/lib/city-aliases";
import { getSection, getWeekendRange, isStaticSection, SECTION_ORDER } from "@/lib/date-utils";
import { watchStorage } from "@/lib/watch-storage";
import { CalendarView } from "@/components/calendar-view";
import { EventList } from "@/components/event-list";
import { EventCard } from "@/components/event-card";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";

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

interface PageInfo {
  label: string;
  key: string;
  sections: {
    label: string;
    key: string;
    events: NormalizedEvent[];
  }[];
}

const BLACKLIST_REASONS = [
  "Spam",
  "Scam / fraud",
  "Selling courses",
  "Irrelevant / non-tech",
  "Duplicate",
  "Misleading",
  "Other",
];

export function HomePageClient({
  initialEvents,
  initialSources,
  initialCities,
  title = "Weekends Plan",
  user,
}: HomePageClientProps) {
  const { preferences, loaded } = usePreferences();

  const [filters, setFilters] = useState<{
    sources: string[];
    cities: string[];
    eventType: "in-person" | "online" | "";
  }>(toFilters(DEFAULT_PREFERENCES));

  const [view, setView] = useState<"grid" | "calendar">(
    DEFAULT_PREFERENCES.view,
  );

  const canModerate = isModerator(user?.role);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [verifiedOverrides, setVerifiedOverrides] = useState<
    Record<string, boolean>
  >({});
  const [blacklistTarget, setBlacklistTarget] =
    useState<NormalizedEvent | null>(null);
  const [blacklistReason, setBlacklistReason] = useState("");
  const [blacklistOther, setBlacklistOther] = useState("");
  const [blacklistBusy, setBlacklistBusy] = useState(false);
  const [blacklistError, setBlacklistError] = useState<string | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<NormalizedEvent | null>(
    null,
  );
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    if (!loaded) return;
    setFilters(toFilters(preferences));
    setView(preferences.view);
  }, [loaded, preferences]);
  const [page, setPage] = useState(0);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);

  // Calendar monthly pagination state
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());

  // Drawer states
  const [selectedDayEvents, setSelectedDayEvents] = useState<{
    date: Date;
    events: NormalizedEvent[];
  } | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<NormalizedEvent | null>(null);

  // LocalStorage watched list initialization and cleanup (Runs strictly once on mount)
  useEffect(() => {
    const apiIds = initialEvents.map((e) => e._id);
    const cleanedIds = watchStorage.cleanWatchedIds(apiIds);
    setWatchedIds(cleanedIds);
  }, [initialEvents]);

  const handleToggleWatch = useCallback((id: string) => {
    setWatchedIds((prev) => {
      const isAlreadyWatched = prev.includes(id);
      const next = isAlreadyWatched ? prev.filter((x) => x !== id) : [...prev, id];
      if (isAlreadyWatched) {
        watchStorage.unwatchEvent(id);
      } else {
        watchStorage.watchEvent(id);
      }
      return next;
    });
  }, []);

  const askVerify = useCallback(
    (id: string) => {
      setVerifyError(null);
      setVerifyTarget(
        initialEvents.find((event) => event._id === id) ?? null,
      );
    },
    [initialEvents],
  );

  const verifyTargetVerified = verifyTarget
    ? (verifiedOverrides[verifyTarget._id] ?? verifyTarget.verified ?? false)
    : false;

  const confirmVerify = useCallback(async () => {
    if (!verifyTarget) return;
    const id = verifyTarget._id;
    setVerifyBusy(true);
    setVerifyError(null);
    try {
      const res = await fetch(`/api/mod/events/${id}/verify`, {
        method: verifyTargetVerified ? "DELETE" : "POST",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setVerifyError(body?.error?.message ?? "Action failed.");
        return;
      }
      setVerifiedOverrides((prev) => ({
        ...prev,
        [id]: !verifyTargetVerified,
      }));
      setVerifyTarget(null);
    } catch {
      setVerifyError("Network error.");
    } finally {
      setVerifyBusy(false);
    }
  }, [verifyTarget, verifyTargetVerified]);

  const submitBlacklist = useCallback(async () => {
    if (!blacklistTarget) return;
    setBlacklistBusy(true);
    setBlacklistError(null);
    const reason =
      blacklistReason === "Other"
        ? blacklistOther.trim()
        : blacklistReason;
    try {
      const res = await fetch(
        `/api/mod/events/${blacklistTarget._id}/blacklist`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reason || undefined }),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setBlacklistError(
          body?.error?.message ?? "Could not blacklist the event.",
        );
        return;
      }
      setHiddenIds((prev) => [...prev, blacklistTarget._id]);
      setBlacklistTarget(null);
      setBlacklistReason("");
      setBlacklistOther("");
    } catch {
      setBlacklistError("Network error.");
    } finally {
      setBlacklistBusy(false);
    }
  }, [blacklistTarget, blacklistReason, blacklistOther]);

  const filteredEvents = useMemo(() => {
    return initialEvents
      .filter((event) => !hiddenIds.includes(event._id))
      .map((event) =>
        verifiedOverrides[event._id] !== undefined
          ? { ...event, verified: verifiedOverrides[event._id] }
          : event,
      )
      .filter((event) => {
        if (filters.sources.length > 0 && !filters.sources.includes(event.sourceName)) {
          return false;
        }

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
  }, [initialEvents, filters, hiddenIds, verifiedOverrides]);

  // Filter events that have been explicitly pinned/watched
  const watchedEvents = useMemo(() => {
    return filteredEvents.filter((e) => watchedIds.includes(e._id));
  }, [filteredEvents, watchedIds]);

  // Events happening on the coming weekend (today included when it is Sat/Sun)
  const weekendEvents = useMemo(() => {
    const { start, end } = getWeekendRange(new Date());
    return filteredEvents.filter((event) => {
      const eventStart = new Date(event.startDateTime);
      return eventStart >= start && eventStart <= end;
    });
  }, [filteredEvents]);

  const sections = useMemo(() => {
    const now = new Date();
    const map = new Map<string, NormalizedEvent[]>();
    const staticKeys: string[] = [];

    for (const event of filteredEvents) {
      const section = getSection(
        new Date(event.startDateTime),
        now,
        event.endDateTime ? new Date(event.endDateTime) : undefined,
      );
      let list = map.get(section.key);
      if (!list) {
        list = [];
        map.set(section.key, list);
        if (isStaticSection(section.key)) {
          staticKeys.push(section.key);
        }
      }
      list.push(event);
    }

    const ordered: {
      label: string;
      key: string;
      events: NormalizedEvent[];
    }[] = [];
    const seenStatic = new Set(staticKeys);

    // Watch list section should appear first if any events are watched
    if (watchedEvents.length > 0) {
      ordered.push({
        label: "Watchlist",
        key: "watch",
        events: watchedEvents,
      });
    }

    for (const key of SECTION_ORDER) {
      if (map.has(key)) {
        const events = map.get(key)!;
        const label = getSection(
          new Date(events[0].startDateTime),
          now,
          events[0].endDateTime ? new Date(events[0].endDateTime) : undefined,
        ).label;
        ordered.push({ label, key, events });
      }
    }

    for (const [key, events] of map) {
      if (!seenStatic.has(key)) {
        const label = getSection(
          new Date(events[0].startDateTime),
          now,
          events[0].endDateTime ? new Date(events[0].endDateTime) : undefined,
        ).label;
        ordered.push({ label, key, events });
      }
    }

    return ordered;
  }, [filteredEvents, watchedEvents]);

  const pages = useMemo(() => {
    const result: PageInfo[] = [];
    let upcomingSections: PageInfo["sections"] = [];
    let thisMonthSection: PageInfo["sections"] = [];
    const monthSections: Map<string, PageInfo["sections"]> = new Map();

    for (const section of sections) {
      if (
        section.key === "watch" ||
        section.key === "live" ||
        section.key === "today" ||
        section.key === "tomorrow" ||
        section.key === "this-weekend" ||
        section.key === "this-week"
      ) {
        upcomingSections.push(section);
      } else if (section.key === "this-month") {
        thisMonthSection.push(section);
      } else {
        const key = section.key;
        if (!monthSections.has(key)) {
          monthSections.set(key, []);
        }
        monthSections.get(key)!.push(section);
      }
    }

    if (upcomingSections.length > 0) {
      result.push({
        label: "Upcoming",
        key: "upcoming",
        sections: upcomingSections,
      });
    }
    if (thisMonthSection.length > 0) {
      result.push({
        label: "This Month",
        key: "this-month",
        sections: thisMonthSection,
      });
    }
    for (const [key, secs] of monthSections) {
      const label = secs[0]?.label || key;
      result.push({ label, key, sections: secs });
    }

    return result;
  }, [sections]);

  useEffect(() => {
    if (pages.length > 0 && page >= pages.length) {
      setPage(0);
    }
  }, [pages.length, page]);

  const currentPage = pages[page] || null;

  const visibleEvents = useMemo(() => {
    if (!currentPage) return 0;
    return currentPage.sections.reduce((sum, s) => {
      // Don't double count watched events in the pagination metrics
      if (s.key === "watch") return sum;
      return sum + s.events.length;
    }, 0);
  }, [currentPage]);

  // Calculate events count for the visible month in calendar view
  const calendarEventsCount = useMemo(() => {
    const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);
    return filteredEvents.filter((e) => {
      const d = new Date(e.startDateTime);
      return d >= start && d <= end;
    }).length;
  }, [filteredEvents, currentMonth]);

  const hasNext = page < pages.length - 1;
  const hasPrev = page > 0;

  const goNext = useCallback(() => {
    if (hasNext) setPage((p) => p + 1);
  }, [hasNext]);

  const goPrev = useCallback(() => {
    if (hasPrev) setPage((p) => p - 1);
  }, [hasPrev]);

  const handleFiltersChange = useCallback(
    (newFilters: {
      sources: string[];
      cities: string[];
      eventType: "in-person" | "online" | "";
    }) => {
      setFilters(newFilters);
      setPage(0);
    },
    [],
  );

  const handleViewChange = useCallback(
    (newView: "grid" | "calendar") => {
      setView(newView);
    },
    [],
  );

  const isCurrentOrPastMonth = useMemo(() => {
    const now = new Date();
    const currentActual = new Date(now.getFullYear(), now.getMonth(), 1);
    const viewMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    return viewMonth <= currentActual;
  }, [currentMonth]);

  const isCalendar = view === "calendar";
  const totalVisible = isCalendar ? calendarEventsCount : visibleEvents;

  const goToPrevMonth = useCallback(() => {
    setCurrentMonth((prev) => {
      const now = new Date();
      const minDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const newDate = new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
      if (newDate < minDate) return prev;
      return newDate;
    });
  }, []);

  const goToNextMonth = useCallback(() => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }, []);

  function renderGridPagination() {
    return (
      <div className="flex items-center justify-between gap-2 sm:order-2 w-full sm:w-auto">
        <button
          onClick={goPrev}
          disabled={!hasPrev}
          className={cn(
            "inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border transition-colors",
            hasPrev
              ? "border-border text-foreground hover:bg-primary"
              : "border-border/50 text-muted-foreground/50 cursor-not-allowed",
          )}
        >
          <FaChevronLeft className="h-4 w-4" />
          Previous
        </button>
        <span className="text-sm font-semibold text-muted-foreground px-2 min-w-[100px] text-center">
          {currentPage.label}
        </span>
        <button
          onClick={goNext}
          disabled={!hasNext}
          className={cn(
            "inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border transition-colors",
            hasNext
              ? "border-border text-foreground hover:bg-primary"
              : "border-border/50 text-muted-foreground/50 cursor-not-allowed",
          )}
        >
          Next
          <FaChevronRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const renderCalenderPagination = useCallback(() => {
    return (
      <div className="flex items-center justify-between gap-2 sm:order-2 w-full sm:w-auto">
        <button
          onClick={goToPrevMonth}
          disabled={isCurrentOrPastMonth}
          className={cn(
            "inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border transition-colors",
            isCurrentOrPastMonth
              ? "border-border/50 text-muted-foreground/50 cursor-not-allowed"
              : "border-border text-foreground hover:bg-primary",
          )}
        >
          <FaChevronLeft className="h-4 w-4" />
          Previous
        </button>
        <span className="text-sm font-semibold text-muted-foreground px-2 min-w-[120px] text-center">
          {new Intl.DateTimeFormat("en-IN", {
            month: "long",
            year: "numeric",
          }).format(currentMonth)}
        </span>
        <button
          onClick={goToNextMonth}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border border-border text-foreground hover:bg-primary transition-colors"
        >
          Next
          <FaChevronRight className="h-4 w-4" />
        </button>
      </div>
    );
  }, [currentMonth, goToPrevMonth, isCurrentOrPastMonth, goToNextMonth]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-3">
            <Image src="/icon.png" alt="" width={28} height={28} className="h-7 w-7" />
            <h1 className="text-xl font-bold tracking-tight">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserAvatar name={user?.name} avatar={user?.avatar} />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <EventFilters
          sources={initialSources}
          cities={initialCities}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          view={view}
          onViewChange={handleViewChange}
          canModerate={canModerate}
          onUploadClick={() => setUploadOpen(true)}
        />

        <div className="mt-2">
          {initialEvents.length === 0 ? (
            <LoadingSkeleton view={view === "calendar" ? "grid" : view} count={8} />
          ) : !isCalendar && (!currentPage || totalVisible === 0) ? (
            <EmptyState
              title="No matching events"
              description="Try changing your filters."
              actionLabel="Clear filters"
              onAction={() => {
                setFilters(toFilters(DEFAULT_PREFERENCES));
              }}
            />
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-end flex-wrap">
                {isCalendar
                  ? renderCalenderPagination()
                  : pages.length > 1 && renderGridPagination()}
              </div>

              {isCalendar ? (
                <>
                  <CalendarView
                    events={filteredEvents}
                    currentMonth={currentMonth}
                    onMonthChange={setCurrentMonth}
                    onSelectEvent={setSelectedEvent}
                    onSelectDayEvents={(date, evts) => setSelectedDayEvents({ date, events: evts })}
                  />

                  {weekendEvents.length > 0 && (
                    <section className="mt-4 animate-fade-in">
                      <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                        <span className="bg-primary/10 text-primary text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {weekendEvents.length}
                        </span>
                        This Weekend
                      </h2>
                      <EventGrid
                        events={weekendEvents}
                        watchedIds={watchedIds}
                        onToggleWatch={handleToggleWatch}
                        canModerate={canModerate}
                        onBlacklist={(id) =>
                          setBlacklistTarget(
                            initialEvents.find((event) => event._id === id) ??
                              null,
                          )
                        }
                        onVerify={askVerify}
                      />
                    </section>
                  )}
                </>
              ) : (
                currentPage.sections.map((section) => (
                  <section key={section.key} className="animate-fade-in">
                    <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                      <span className="bg-primary/10 text-primary text-xs font-medium px-2.5 py-0.5 rounded-full">
                        {section.events.length}
                      </span>
                      {section.label}
                    </h2>
                    <EventGrid
                      events={section.events}
                      watchedIds={watchedIds}
                      onToggleWatch={handleToggleWatch}
                      canModerate={canModerate}
                      onBlacklist={(id) =>
                        setBlacklistTarget(
                          initialEvents.find((event) => event._id === id) ??
                            null,
                        )
                      }
                      onVerify={askVerify}
                    />
                  </section>
                ))
              )}
            </div>
          )}
        </div>
      </main>

      {/* Day Events List Drawer */}
      <Drawer
        open={!!selectedDayEvents}
        onOpenChange={(open) => !open && setSelectedDayEvents(null)}
      >
        <DrawerContent className="max-h-[85vh]">
          <div className="mx-auto w-full max-w-7xl overflow-y-auto px-6 py-4 flex flex-col items-center">
            <DrawerHeader className="px-0">
              <DrawerTitle className="text-xl">
                Events on{" "}
                {selectedDayEvents
                  ? new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "full",
                    }).format(selectedDayEvents.date)
                  : ""}
              </DrawerTitle>
              <DrawerDescription className="px-0">
                Click any event to view details or register.
              </DrawerDescription>
            </DrawerHeader>

            {selectedDayEvents && (
              <div className="py-4">
                <EventList
                  events={selectedDayEvents.events}
                  watchedIds={watchedIds}
                  onToggleWatch={handleToggleWatch}
                  canModerate={canModerate}
                  onBlacklist={(id) =>
                    setBlacklistTarget(
                      initialEvents.find((event) => event._id === id) ?? null,
                    )
                  }
                  onVerify={askVerify}
                />
              </div>
            )}

            <DrawerFooter className="px-0 mt-4">
              <DrawerClose asChild>
                <Button variant="outline" className="w-full">
                  Close
                </Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Blacklist reason drawer */}
      <Drawer
        open={!!blacklistTarget}
        onOpenChange={(open) => {
          if (!open) {
            setBlacklistTarget(null);
            setBlacklistReason("");
            setBlacklistOther("");
            setBlacklistError(null);
          }
        }}
      >
        <DrawerContent className="max-h-[85vh]">
          <div className="mx-auto w-full max-w-lg overflow-y-auto px-6 py-4">
            <DrawerHeader className="px-0">
              <DrawerTitle>Blacklist event</DrawerTitle>
              <DrawerDescription className="line-clamp-2">
                {blacklistTarget?.title}
              </DrawerDescription>
            </DrawerHeader>

            <div className="space-y-4 py-2">
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">
                  Reason (optional)
                </legend>
                <div className="flex flex-wrap gap-2">
                  {BLACKLIST_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      aria-pressed={blacklistReason === reason}
                      onClick={() =>
                        setBlacklistReason(
                          blacklistReason === reason ? "" : reason,
                        )
                      }
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm transition-colors",
                        blacklistReason === reason
                          ? "border-destructive bg-destructive/15 text-destructive"
                          : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </fieldset>

              {blacklistReason === "Other" && (
                <div className="space-y-2">
                  <label
                    htmlFor="blacklist-other"
                    className="text-sm font-medium"
                  >
                    Specific reason
                  </label>
                  <input
                    id="blacklist-other"
                    value={blacklistOther}
                    onChange={(event) => setBlacklistOther(event.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Describe why this event should be blacklisted"
                  />
                </div>
              )}

              {blacklistError && (
                <p className="text-sm text-destructive" role="alert">
                  {blacklistError}
                </p>
              )}
            </div>

            <DrawerFooter className="px-0">
              <Button
                variant="destructive"
                onClick={submitBlacklist}
                disabled={blacklistBusy}
              >
                {blacklistBusy ? "Blacklisting…" : "Blacklist event"}
              </Button>
              <DrawerClose asChild>
                <Button variant="outline">Cancel</Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />

      <ConfirmDialog
        open={!!verifyTarget}
        onOpenChange={(open) => {
          if (!open) {
            setVerifyTarget(null);
            setVerifyError(null);
          }
        }}
        title={
          verifyTargetVerified ? "Unverify this event?" : "Verify this event?"
        }
        description={
          verifyTargetVerified
            ? "The verified badge will be removed from the event card."
            : "This marks the event as reviewed and confirmed as legitimate."
        }
        confirmLabel={verifyTargetVerified ? "Unverify" : "Verify"}
        busy={verifyBusy}
        error={verifyError}
        onConfirm={confirmVerify}
      />
    </div>
  );
}
