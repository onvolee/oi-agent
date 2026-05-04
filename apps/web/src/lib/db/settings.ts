import { getDb } from "./client";

export type ProviderKind = "chat" | "image";

export type ProviderConfig = {
  apiUrl: string;
  apiKey: string;
  models: string[];
};

export type ProviderConfigPatch = Partial<ProviderConfig>;

const KEY_PREFIX = "provider:";

const DEFAULT_CONFIG: ProviderConfig = {
  apiUrl: "",
  apiKey: "",
  models: [],
};

type Row = { value: string };

function parseConfig(raw: string): ProviderConfig {
  try {
    const parsed = JSON.parse(raw) as Partial<ProviderConfig> | null;
    return {
      apiUrl: typeof parsed?.apiUrl === "string" ? parsed.apiUrl : "",
      apiKey: typeof parsed?.apiKey === "string" ? parsed.apiKey : "",
      models: Array.isArray(parsed?.models)
        ? parsed.models.filter((m): m is string => typeof m === "string")
        : [],
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function getProviderConfig(kind: ProviderKind): ProviderConfig {
  const row = getDb()
    .prepare<[string], Row>("SELECT value FROM settings WHERE key = ?")
    .get(`${KEY_PREFIX}${kind}`);
  if (!row) return { ...DEFAULT_CONFIG };
  return parseConfig(row.value);
}

export function listProviderConfigs(): Record<ProviderKind, ProviderConfig> {
  return {
    chat: getProviderConfig("chat"),
    image: getProviderConfig("image"),
  };
}

// Merge `patch` into the existing row. Missing keys keep their current value;
// callers that want to clear a field must pass an explicit empty value.
export function upsertProviderConfig(
  kind: ProviderKind,
  patch: ProviderConfigPatch,
): ProviderConfig {
  const current = getProviderConfig(kind);
  const next: ProviderConfig = {
    apiUrl: patch.apiUrl ?? current.apiUrl,
    apiKey: patch.apiKey ?? current.apiKey,
    models: patch.models ?? current.models,
  };

  getDb()
    .prepare(
      `INSERT INTO settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .run(`${KEY_PREFIX}${kind}`, JSON.stringify(next), Date.now());

  return next;
}

// Mask the secret part of a key — keeps prefix + last 4 chars so users can
// recognise which key is set without exposing the full secret to the client.
export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "•".repeat(trimmed.length);
  const head = trimmed.slice(0, 3);
  const tail = trimmed.slice(-4);
  return `${head}•••••${tail}`;
}
