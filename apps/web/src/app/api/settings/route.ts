import { type ProviderKind, upsertProviderConfig } from "@/lib/db/settings";
import {
  type SettingsPatch,
  getSettingsView,
} from "@/lib/settings-server";

export const runtime = "nodejs";

export type { ProviderConfigView, SettingsPatch, SettingsView } from "@/lib/settings-server";

const KINDS: ProviderKind[] = ["chat", "image"];

export async function GET(): Promise<Response> {
  return Response.json(getSettingsView());
}

export async function PUT(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as SettingsPatch | null;
  if (!body || typeof body !== "object") {
    return Response.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  for (const kind of KINDS) {
    const section = body[kind];
    if (!section) continue;

    const patch: { apiUrl?: string; apiKey?: string; models?: string[] } = {};

    if (typeof section.apiUrl === "string") {
      patch.apiUrl = section.apiUrl.trim();
    }
    // Treat empty / whitespace-only key as "keep existing" so the client can
    // submit the form without re-typing the secret.
    if (typeof section.apiKey === "string" && section.apiKey.trim().length > 0) {
      patch.apiKey = section.apiKey;
    }
    if (Array.isArray(section.models)) {
      patch.models = section.models
        .filter((m): m is string => typeof m === "string")
        .map((m) => m.trim())
        .filter(Boolean);
    }

    if (Object.keys(patch).length > 0) {
      upsertProviderConfig(kind, patch);
    }
  }

  return Response.json(getSettingsView());
}
