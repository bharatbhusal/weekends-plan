"use client";

import { useEffect, useState } from "react";
import { sourceConfigs } from "@/config/sources";
import { usePreferences } from "@/lib/use-preferences";
import { DEFAULT_PREFERENCES, Preferences } from "@/types/preferences";
import { Button } from "@/components/ui/button";

interface PreferencesFormProps {
  cities: string[];
}

const SELECT_CLASS =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

export function PreferencesForm({ cities }: PreferencesFormProps) {
  const { preferences, savePreferences, loaded } = usePreferences();
  const [draft, setDraft] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (loaded) setDraft(preferences);
  }, [loaded, preferences]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1000);
    return () => clearTimeout(timer);
  }, [saved]);

  const update = (patch: Partial<Preferences>) => {
    setSaved(false);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const enabledSources = sourceConfigs.filter((source) => source.enabled);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="pref-city" label="City">
          <select
            id="pref-city"
            className={SELECT_CLASS}
            value={draft.city}
            onChange={(event) => update({ city: event.target.value })}
          >
            <option value="">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </Field>

        <Field id="pref-source" label="Source">
          <select
            id="pref-source"
            className={SELECT_CLASS}
            value={draft.source}
            onChange={(event) => update({ source: event.target.value })}
          >
            <option value="">All sources</option>
            {enabledSources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.name}
              </option>
            ))}
          </select>
        </Field>

        <Field id="pref-type" label="Event type">
          <select
            id="pref-type"
            className={SELECT_CLASS}
            value={draft.eventType}
            onChange={(event) =>
              update({
                eventType: event.target.value as Preferences["eventType"],
              })
            }
          >
            <option value="">All types</option>
            <option value="in-person">In person</option>
            <option value="online">Online</option>
          </select>
        </Field>

        <Field id="pref-view" label="Default view">
          <select
            id="pref-view"
            className={SELECT_CLASS}
            value={draft.view}
            onChange={(event) =>
              update({ view: event.target.value as Preferences["view"] })
            }
          >
            <option value="calendar">Calendar</option>
            <option value="grid">Grid</option>
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => {
            savePreferences(draft);
            setSaved(true);
          }}
        >
          {saved ? "Saved" : "Save preferences"}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            update(DEFAULT_PREFERENCES);
          }}
        >
          Reset to defaults
        </Button>
      </div>
    </div>
  );
}
