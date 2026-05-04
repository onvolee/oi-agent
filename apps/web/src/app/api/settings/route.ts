import {
  type ProviderConfig,
  type ProviderKind,
  listProviderConfigs,
  maskApiKey,
  upsertProviderConfig,
} from "@/lib/db/settings";

export const runtime = "nodejs";

export type ProviderConfigView = {
  apiUrl: string;
  hasKey: boolean;
  apiKeyMask: string;
  models: string[];
};

export type SettingsView = Record<ProviderKind, ProviderConfigView>;

export type SettingsPatch = Partial<
  Record<
    ProviderKind,
    {
      apiUrl?: string;
      // Empty string ⇒ "do not change". Pass a non-empty string to overwrite.
      apiKey?: string;
      models?: string[];
    }
  >
>;

const KINDS: ProviderKind[] = ["chat", "image"];

function toView(cfg: ProviderConfig): ProviderConfigView {
  return {
    apiUrl: cfg.apiUrl,
    hasKey: cfg.apiKey.length > 0,
    apiKeyMask: maskApiKey(cfg.apiKey),
    models: cfg.models,
  };
}

function snapshot(): SettingsView {
  const configs = listProviderConfigs();
  return {
    chat: toView(configs.chat),
    image: toView(configs.image),
  };
}

export async function GET(): Promise<Response> {
  return Response.json(snapshot());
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

  return Response.json(snapshot());
}
