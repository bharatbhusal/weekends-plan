import { Skeleton } from "@/components/ui/skeleton";

/** Month grid placeholder that mirrors CalendarView's shape. */
export function CalendarSkeleton() {
  return (
    <div
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
      role="status"
      aria-busy="true"
      aria-label="Loading calendar"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <Skeleton className="h-9 w-24 rounded-md" />
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-9 w-20 rounded-md" />
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={`head-${index}`} className="mx-auto h-6 w-10 rounded-md" />
        ))}
        {Array.from({ length: 35 }).map((_, index) => (
          <Skeleton key={`cell-${index}`} className="h-14 w-full rounded-md sm:h-16" />
        ))}
      </div>
    </div>
  );
}
