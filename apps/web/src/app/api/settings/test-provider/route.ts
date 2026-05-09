import {
  type ProviderKind,
  getProviderConfig,
} from "@/lib/db/settings";
import { buildChatModel } from "@oi-agent/agent";
import { generateText } from "ai";

export const runtime = "nodejs";
export const maxDuration = 30;

type TestRequest = {
  kind?: ProviderKind;
  apiUrl?: string;
  apiKey?: string;
  modelId?: string;
};

export type TestResponse =
  | {
      ok: true;
      kind: ProviderKind;
      // chat: model id reached + a sample of the response. image: count of
      // listed models from /models.
      modelId?: string;
      sample?: string;
      modelCount?: number;
    }
  | { ok: false; status?: number; error: string; hint?: string };

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

// Return a one-line hint when the error suggests a misconfigured base URL.
// AI SDK appends `/chat/completions` to the baseURL; users routinely forget
// the `/v1` segment that most OpenAI-compatible gateways require.
function hintFor(baseURL: string, message: string): string | undefined {
  const lower = message.toLowerCase();
  const looksLikeNotFound =
    lower.includes("404") ||
    lower.includes("not found") ||
    lower.includes("no such");
  const missingVersion = !/\/v\d+(\b|\/)/.test(baseURL);
  if (looksLikeNotFound && missingVersion) {
    return `Try setting API URL to "${normalizeBaseUrl(baseURL)}/v1" — most OpenAI-compatible gateways need the /v1 prefix.`;
  }
  return undefined;
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as TestRequest | null;
  const kind: ProviderKind = body?.kind === "image" ? "image" : "chat";

  const stored = getProviderConfig(kind);
  const apiUrl = (body?.apiUrl?.trim() || stored.apiUrl).trim();
  const apiKey = (body?.apiKey?.trim() || stored.apiKey).trim();

  if (!apiUrl || !apiKey) {
    return Response.json(
      {
        ok: false,
        error: !apiUrl ? "Missing apiUrl" : "Missing apiKey",
      } satisfies TestResponse,
      { status: 400 },
    );
  }

  if (kind === "image") return testListModels(apiUrl, apiKey);
  return testChatRoundtrip({
    apiUrl,
    apiKey,
    modelId: (body?.modelId?.trim() || stored.models[0] || "").trim(),
  });
}

// chat tab: hit the real /chat/completions path with a tiny prompt. Catches
// missing /v1, wrong model id, and auth issues all in one call.
async function testChatRoundtrip({
  apiUrl,
  apiKey,
  modelId,
}: {
  apiUrl: string;
  apiKey: string;
  modelId: string;
}): Promise<Response> {
  if (!modelId) {
    return Response.json({
      ok: false,
      error: "Add at least one model id before testing.",
    } satisfies TestResponse);
  }

  try {
    const model = await buildChatModel({
      baseURL: normalizeBaseUrl(apiUrl),
      apiKey,
      modelId,
    });
    const { text } = await generateText({
      model,
      prompt: "Reply with the single word: pong",
      maxOutputTokens: 8,
      abortSignal: AbortSignal.timeout(15_000),
    });
    return Response.json({
      ok: true,
      kind: "chat",
      modelId,
      sample: text.trim().slice(0, 60),
    } satisfies TestResponse);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Request timed out after 15s"
          : err.message
        : "Unknown error";
    return Response.json({
      ok: false,
      error: message,
      hint: hintFor(apiUrl, message),
    } satisfies TestResponse);
  }
}

// image tab: image generation costs money per call, so probe via the cheap
// /models listing endpoint. Doesn't validate model ids — tradeoff acknowledged.
async function testListModels(
  apiUrl: string,
  apiKey: string,
): Promise<Response> {
  let target: URL;
  try {
    target = new URL(`${normalizeBaseUrl(apiUrl)}/models`);
  } catch {
    return Response.json({
      ok: false,
      error: "Invalid API URL",
    } satisfies TestResponse);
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
      const snippet = text.slice(0, 240) || `HTTP ${res.status}`;
      return Response.json({
        ok: false,
        status: res.status,
        error: snippet,
        hint: hintFor(apiUrl, snippet),
      } satisfies TestResponse);
    }

    const json = (await res.json().catch(() => null)) as
      | { data?: unknown[] }
      | unknown[]
      | null;
    const modelCount = Array.isArray(json)
      ? json.length
      : Array.isArray(json?.data)
        ? json.data.length
        : 0;
    return Response.json({
      ok: true,
      kind: "image",
      modelCount,
    } satisfies TestResponse);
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
      hint: hintFor(apiUrl, message),
    } satisfies TestResponse);
  } finally {
    clearTimeout(timeout);
  }
}
