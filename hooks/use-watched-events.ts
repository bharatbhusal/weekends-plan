"use client";

import { useCallback, useEffect, useState } from "react";
import { NormalizedEvent } from "@/types/event";
import { watchStorage } from "@/lib/watch-storage";

/** Watchlist state backed by localStorage, pruned against the current events. */
export function useWatchedEvents(events: NormalizedEvent[]) {
  const [watchedIds, setWatchedIds] = useState<string[]>([]);

  useEffect(() => {
    const apiIds = events.map((event) => event._id);
    setWatchedIds(watchStorage.cleanWatchedIds(apiIds));
  }, [events]);

  const toggleWatch = useCallback((id: string) => {
    setWatchedIds((prev) => {
      const isWatched = prev.includes(id);
      if (isWatched) {
        watchStorage.unwatchEvent(id);
        return prev.filter((x) => x !== id);
      }
      watchStorage.watchEvent(id);
      return [...prev, id];
    });
  }, []);

  return { watchedIds, toggleWatch };
}
