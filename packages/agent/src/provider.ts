import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  type ImageModel,
  type LanguageModel,
  type LanguageModelMiddleware,
  wrapLanguageModel,
} from "ai";

export type ChatModelInput = {
  baseURL: string;
  apiKey: string;
  modelId: string;
};

export type ImageModelInput = ChatModelInput;

let cachedDevMiddleware: LanguageModelMiddleware | null | undefined;

// Lazily load the AI SDK DevTools middleware in non-production builds. The
// dynamic `import()` lets bundlers (Next.js / Turbopack) drop the module
// from the production chunk via static `process.env.NODE_ENV` substitution.
async function getDevMiddleware(): Promise<LanguageModelMiddleware | null> {
  if (process.env.NODE_ENV === "production") return null;
  if (cachedDevMiddleware !== undefined) return cachedDevMiddleware;
  const mod = await import("@ai-sdk/devtools");
  cachedDevMiddleware = mod.devToolsMiddleware();
  return cachedDevMiddleware;
}

// Build a chat-capable LanguageModel from an OpenAI-compatible endpoint. Wraps
// with the AI SDK DevTools middleware in development so dev-only tooling keeps
// working regardless of where the credentials came from (env or DB).
export async function buildChatModel(
  input: ChatModelInput,
): Promise<LanguageModel> {
  const provider = createOpenAICompatible({
    name: "custom",
    baseURL: input.baseURL,
    apiKey: input.apiKey,
    includeUsage: true,
  });

  const model = provider(input.modelId);
  const middleware = await getDevMiddleware();
  return middleware ? wrapLanguageModel({ model, middleware }) : model;
}

// Read provider config from process.env. Throws on first call if missing —
// callers should treat this as a fallback when no DB-backed config exists.
export async function buildChatModelFromEnv(): Promise<LanguageModel> {
  const baseURL = process.env.OPENAI_BASE_URL;
  const apiKey = process.env.OPENAI_API_KEY;
  const modelId = process.env.OPENAI_MODEL ?? "gpt-4o";

  if (!baseURL) {
    throw new Error(
      "OPENAI_BASE_URL is not set. Configure a provider in Settings, or define it in .env.local.",
    );
  }
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set. Configure a provider in Settings, or define it in .env.local.",
    );
  }

  return buildChatModel({ baseURL, apiKey, modelId });
}

// Build an OpenAI-compatible image model. Mirrors `buildChatModel` so callers
// can resolve image providers from the same DB-backed settings.
export function buildImageModel(input: ImageModelInput): ImageModel {
  const provider = createOpenAICompatible({
    name: "custom",
    baseURL: input.baseURL,
    apiKey: input.apiKey,
  });
  return provider.imageModel(input.modelId);
}
