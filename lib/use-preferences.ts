"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_KEY,
  Preferences,
} from "@/types/preferences";

function migrate(raw: string): Partial<Preferences> {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const migrated: Partial<Preferences> = {};

  if (typeof parsed.city === "string") migrated.city = parsed.city;
  else if (Array.isArray(parsed.cities)) migrated.city = parsed.cities[0] ?? "";

  if (typeof parsed.source === "string") migrated.source = parsed.source;
  else if (Array.isArray(parsed.sources))
    migrated.source = parsed.sources[0] ?? "";

  if (
    parsed.eventType === "in-person" ||
    parsed.eventType === "online" ||
    parsed.eventType === ""
  ) {
    migrated.eventType = parsed.eventType;
  } else if (Array.isArray(parsed.eventTypes)) {
    migrated.eventType =
      parsed.eventTypes.length === 1 ? parsed.eventTypes[0] : "";
  }

  if (parsed.view === "grid" || parsed.view === "calendar") {
    migrated.view = parsed.view;
  }

  return migrated;
}

export function usePreferences() {
  const [preferences, setPreferences] =
    useState<Preferences>(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PREFERENCES_KEY);
      if (raw) {
        setPreferences({ ...DEFAULT_PREFERENCES, ...migrate(raw) });
      }
    } catch {
      // Malformed or unavailable storage: keep the defaults.
    }
    setLoaded(true);
  }, []);

  const savePreferences = useCallback((next: Preferences) => {
    setPreferences(next);
    try {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable (private mode); the app still works.
    }
  }, []);

  return { preferences, savePreferences, loaded };
}
