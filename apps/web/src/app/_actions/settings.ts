"use server";

import { type ProviderKind, upsertProviderConfig } from "@/lib/db/settings";
import {
  type SettingsPatch,
  type SettingsView,
  getSettingsView,
} from "@/lib/settings-server";

const KINDS: ProviderKind[] = ["chat", "image"];

// Apply a partial settings patch and return the fresh server-side view.
// Mirrors the PUT /api/settings semantics (empty key ⇒ keep existing) so the
// SettingsProvider can swap fetch() → action call without behavior changes.
export async function saveSettingsAction(
  patch: SettingsPatch,
): Promise<SettingsView> {
  if (!patch || typeof patch !== "object") {
    throw new Error("Invalid settings patch");
  }

  for (const kind of KINDS) {
    const section = patch[kind];
    if (!section) continue;

    const next: { apiUrl?: string; apiKey?: string; models?: string[] } = {};

    if (typeof section.apiUrl === "string") {
      next.apiUrl = section.apiUrl.trim();
    }
    if (
      typeof section.apiKey === "string" &&
      section.apiKey.trim().length > 0
    ) {
      next.apiKey = section.apiKey;
    }
    if (Array.isArray(section.models)) {
      next.models = section.models
        .filter((m): m is string => typeof m === "string")
        .map((m) => m.trim())
        .filter(Boolean);
    }

    if (Object.keys(next).length > 0) {
      upsertProviderConfig(kind, next);
    }
  }

  return getSettingsView();
}
