export interface Preferences {
  city: string;
  eventType: "in-person" | "online" | "";
  view: "grid" | "calendar";
}

export const DEFAULT_PREFERENCES: Preferences = {
  city: "Hyderabad",
  eventType: "in-person",
  view: "calendar",
};

export const PREFERENCES_KEY = "weekends-plan:preferences";

/** Map saved preferences onto the home page filter state. */
export function toFilters(preferences: Preferences): {
  cities: string[];
  eventType: "in-person" | "online" | "";
} {
  return {
    cities: preferences.city ? [preferences.city] : [],
    eventType: preferences.eventType,
  };
}
