import { Skeleton } from "@/components/ui/skeleton";

/** Sticky app header placeholder with logo, title and avatar. */
export function HeaderSkeleton({ back = false }: { back?: boolean }) {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        {back ? (
          <Skeleton className="h-9 w-9 rounded-full" />
        ) : (
          <Skeleton className="h-7 w-7 rounded-md" />
        )}
        <Skeleton className="h-6 w-32" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
    </header>
  );
}

/** Page title + subtitle placeholder. */
export function PageHeadingSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
  );
}
