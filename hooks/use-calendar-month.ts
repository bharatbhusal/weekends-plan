"use client";

import { useCallback, useMemo, useState } from "react";

/** Calendar month pagination that never goes before the current month. */
export function useCalendarMonth() {
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());

  const isCurrentOrPastMonth = useMemo(() => {
    const now = new Date();
    const currentActual = new Date(now.getFullYear(), now.getMonth(), 1);
    const viewMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      1,
    );
    return viewMonth <= currentActual;
  }, [currentMonth]);

  const goToPrevMonth = useCallback(() => {
    setCurrentMonth((prev) => {
      const now = new Date();
      const minDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const next = new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
      return next < minDate ? prev : next;
    });
  }, []);

  const goToNextMonth = useCallback(() => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }, []);

  return {
    currentMonth,
    setCurrentMonth,
    isCurrentOrPastMonth,
    goToPrevMonth,
    goToNextMonth,
  };
}
