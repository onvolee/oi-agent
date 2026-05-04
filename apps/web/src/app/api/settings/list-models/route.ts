import {
  type ProviderKind,
  getProviderConfig,
} from "@/lib/db/settings";

export const runtime = "nodejs";

type ListModelsRequest = {
  kind?: ProviderKind;
  apiUrl?: string;
  apiKey?: string;
};

export type ListModelsResponse =
  | { ok: true; models: string[] }
  | { ok: false; status?: number; error: string };

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as ListModelsRequest | null;
  const kind: ProviderKind = body?.kind === "image" ? "image" : "chat";

  const stored = getProviderConfig(kind);
  const apiUrl = (body?.apiUrl?.trim() || stored.apiUrl).trim();
  const apiKey = (body?.apiKey?.trim() || stored.apiKey).trim();

  if (!apiUrl || !apiKey) {
    return Response.json(
      {
        ok: false,
        error: !apiUrl ? "Missing apiUrl" : "Missing apiKey",
      } satisfies ListModelsResponse,
      { status: 400 },
    );
  }

  let target: URL;
  try {
    target = new URL(`${normalizeBaseUrl(apiUrl)}/models`);
  } catch {
    return Response.json(
      { ok: false, error: "Invalid API URL" } satisfies ListModelsResponse,
      { status: 400 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(target, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return Response.json({
        ok: false,
        status: res.status,
        error: text.slice(0, 240) || `HTTP ${res.status}`,
      } satisfies ListModelsResponse);
    }

    const json = (await res.json().catch(() => null)) as
      | { data?: Array<{ id?: unknown }> }
      | Array<{ id?: unknown }>
      | null;
    const raw = Array.isArray(json) ? json : (json?.data ?? []);
    const models = Array.from(
      new Set(
        raw
          .map((m) => (typeof m?.id === "string" ? m.id.trim() : ""))
          .filter(Boolean),
      ),
    ).sort();

    return Response.json({ ok: true, models } satisfies ListModelsResponse);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Request timed out after 10s"
          : err.message
        : "Network error";
    return Response.json({
      ok: false,
      error: message,
    } satisfies ListModelsResponse);
  } finally {
    clearTimeout(timeout);
  }
}
