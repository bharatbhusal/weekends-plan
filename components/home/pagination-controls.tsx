"use client";

import { Button } from "@/components/ui/button";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

interface GridPaginationProps {
  label: string;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function GridPagination({
  label,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: GridPaginationProps) {
  return (
    <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
      <Button variant="outline" size="sm" onClick={onPrev} disabled={!hasPrev}>
        <FaChevronLeft className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
        Previous
      </Button>
      <span className="min-w-[100px] px-2 text-center text-sm font-semibold text-muted-foreground">
        {label}
      </span>
      <Button variant="outline" size="sm" onClick={onNext} disabled={!hasNext}>
        Next
        <FaChevronRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

interface CalendarPaginationProps {
  label: string;
  canGoPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function CalendarPagination({
  label,
  canGoPrev,
  onPrev,
  onNext,
}: CalendarPaginationProps) {
  return (
    <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
      <Button
        variant="outline"
        size="sm"
        onClick={onPrev}
        disabled={!canGoPrev}
      >
        <FaChevronLeft className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
        Previous
      </Button>
      <span className="min-w-[120px] px-2 text-center text-sm font-semibold text-muted-foreground">
        {label}
      </span>
      <Button variant="outline" size="sm" onClick={onNext}>
        Next
        <FaChevronRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}
