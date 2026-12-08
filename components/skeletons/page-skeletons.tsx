import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, PageHeadingSkeleton } from "./primitives";
import { EventGridSkeleton, EventRowListSkeleton } from "./event-skeletons";
import { CalendarSkeleton } from "./calendar-skeleton";

function FiltersSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-md" />
          <Skeleton className="h-10 w-10 rounded-md" />
          <Skeleton className="h-10 flex-1 rounded-md" />
          <Skeleton className="h-10 w-10 rounded-md" />
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
          <Skeleton className="h-9 flex-1 rounded-md sm:max-w-[180px]" />
          <Skeleton className="h-9 flex-1 rounded-md sm:max-w-[140px]" />
        </div>
      </div>
    </div>
  );
}

function SectionHeadingSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="h-5 w-10 rounded-full" />
      <Skeleton className="h-6 w-32" />
    </div>
  );
}

/** Full home page: header, filters, section heading and event cards. */
export function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSkeleton />
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <FiltersSkeleton />
        <div className="mt-4 space-y-6">
          <div className="space-y-4">
            <SectionHeadingSkeleton />
            <EventGridSkeleton count={6} />
          </div>
        </div>
      </main>
    </div>
  );
}

/** Calendar view: header, filters, month grid. */
export function HomeCalendarSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSkeleton />
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <FiltersSkeleton />
        <div className="mt-4">
          <CalendarSkeleton />
        </div>
      </main>
    </div>
  );
}

/** Profile page: header with back button, identity card and preferences form. */
export function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSkeleton back />
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:px-6">
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-28" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-20 rounded-lg" />
            <Skeleton className="h-20 rounded-lg" />
          </div>
        </div>
        <div className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full max-w-sm" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      </main>
    </div>
  );
}

/** Moderation list pages: heading and event rows. */
export function ModListSkeleton() {
  return (
    <div className="space-y-4">
      <PageHeadingSkeleton />
      <EventRowListSkeleton count={6} />
    </div>
  );
}

/** Moderation logs: heading and log entries. */
export function LogsSkeleton() {
  return (
    <div className="space-y-4">
      <PageHeadingSkeleton />
      <div
        className="space-y-2"
        role="status"
        aria-busy="true"
        aria-label="Loading logs"
      >
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="rounded-lg border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-28" />
              <Skeleton className="ml-auto h-4 w-36" />
            </div>
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Admin users page: heading and user cards with avatar, identity and action. */
export function UsersSkeleton() {
  return (
    <div className="space-y-4">
      <PageHeadingSkeleton />
      <div
        className="space-y-2"
        role="status"
        aria-busy="true"
        aria-label="Loading users"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4"
          >
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
