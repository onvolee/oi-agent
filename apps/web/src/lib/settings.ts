"use client";

import { saveSettingsAction } from "@/app/_actions/settings";
import type {
  SettingsPatch,
  SettingsView,
} from "@/lib/settings-server";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type { SettingsPatch, SettingsView } from "@/lib/settings-server";

export type ProviderFormValues = {
  apiUrl: string;
  // Empty string ⇒ "keep the existing key". The client never sees the real one.
  apiKey: string;
  // Multiline textarea content. Split on \n at submit time.
  models: string;
};

export type SettingsFormValues = {
  chat: ProviderFormValues;
  image: ProviderFormValues;
};

export const EMPTY_FORM_VALUES: SettingsFormValues = {
  chat: { apiUrl: "", apiKey: "", models: "" },
  image: { apiUrl: "", apiKey: "", models: "" },
};

export function viewToFormValues(view: SettingsView): SettingsFormValues {
  return {
    chat: {
      apiUrl: view.chat.apiUrl,
      apiKey: "",
      models: view.chat.models.join("\n"),
    },
    image: {
      apiUrl: view.image.apiUrl,
      apiKey: "",
      models: view.image.models.join("\n"),
    },
  };
}

export function formValuesToPatch(values: SettingsFormValues): SettingsPatch {
  return {
    chat: {
      apiUrl: values.chat.apiUrl,
      apiKey: values.chat.apiKey,
      models: splitLines(values.chat.models),
    },
    image: {
      apiUrl: values.image.apiUrl,
      apiKey: values.image.apiKey,
      models: splitLines(values.image.models),
    },
  };
}

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

type SettingsContextValue = {
  view: SettingsView | null;
  error: string | null;
  hydrated: boolean;
  refresh: () => Promise<void>;
  save: (values: SettingsFormValues) => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

// App-level provider so a save from any component (Settings dialog) is
// immediately observed by every other consumer (e.g. the chat model picker).
// `initialView` is server-rendered (see app/layout.tsx) so the first paint has
// settings already populated — no model-picker flash on first load.
export function SettingsProvider({
  children,
  initialView,
}: {
  children: ReactNode;
  initialView?: SettingsView | null;
}) {
  const [view, setView] = useState<SettingsView | null>(initialView ?? null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (!res.ok) {
        setError(`GET /api/settings failed (${res.status})`);
        return;
      }
      const json = (await res.json()) as SettingsView;
      setView(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    }
  }, []);

  // Defensive bootstrap: only fetch if we didn't get an initialView (e.g.
  // legacy callers, or future code paths that mount this provider outside the
  // root layout). Don't depend on `view` — refresh() is invoked explicitly
  // from save().
  useEffect(() => {
    if (view === null) void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  const save = useCallback(async (values: SettingsFormValues) => {
    const next = await saveSettingsAction(formValuesToPatch(values));
    setView(next);
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      view,
      error,
      hydrated: view !== null,
      refresh,
      save,
    }),
    [view, error, refresh, save],
  );

  return createElement(SettingsContext.Provider, { value }, children);
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within <SettingsProvider>");
  }
  return ctx;
}
