export interface Preferences {
  city: string;
  source: string;
  eventType: "in-person" | "online" | "";
  view: "grid" | "calendar";
}

export const DEFAULT_PREFERENCES: Preferences = {
  city: "Hyderabad",
  source: "",
  eventType: "in-person",
  view: "calendar",
};

export const PREFERENCES_KEY = "weekends-plan:preferences";

/** Map saved preferences onto the home page filter state. */
export function toFilters(preferences: Preferences): {
  sources: string[];
  cities: string[];
  eventType: "in-person" | "online" | "";
} {
  return {
    sources: preferences.source ? [preferences.source] : [],
    cities: preferences.city ? [preferences.city] : [],
    eventType: preferences.eventType,
  };
}
