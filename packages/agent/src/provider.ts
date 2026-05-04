import { devToolsMiddleware } from "@ai-sdk/devtools";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { type ImageModel, type LanguageModel, wrapLanguageModel } from "ai";

export type ChatModelInput = {
  baseURL: string;
  apiKey: string;
  modelId: string;
};

export type ImageModelInput = ChatModelInput;

// Build a chat-capable LanguageModel from an OpenAI-compatible endpoint. Wraps
// with the AI SDK DevTools middleware in development so dev-only tooling keeps
// working regardless of where the credentials came from (env or DB).
export function buildChatModel(input: ChatModelInput): LanguageModel {
  const provider = createOpenAICompatible({
    name: "custom",
    baseURL: input.baseURL,
    apiKey: input.apiKey,
    includeUsage: true,
  });

  const model = provider(input.modelId);

  return process.env.NODE_ENV === "production"
    ? model
    : wrapLanguageModel({ model, middleware: devToolsMiddleware() });
}

// Read provider config from process.env. Throws on first call if missing —
// callers should treat this as a fallback when no DB-backed config exists.
export function buildChatModelFromEnv(): LanguageModel {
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
