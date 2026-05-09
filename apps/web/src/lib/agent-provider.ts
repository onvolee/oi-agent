import "server-only";

import { getProviderConfig } from "@/lib/db/settings";
import {
  buildChatModel,
  buildChatModelFromEnv,
  buildImageModel,
  type ChatModelInput,
} from "@oi-agent/agent";
import type { ImageModel, LanguageModel } from "ai";

// Resolve the chat LanguageModel for an incoming request.
//
// Lookup order:
//   1. DB-backed `provider:chat` config — set via the Settings dialog.
//      Caller may override the model id; otherwise the first configured
//      model is used. An override that isn't in the configured list is
//      ignored to prevent the client from sneaking in arbitrary ids.
//   2. process.env (OPENAI_BASE_URL / OPENAI_API_KEY / OPENAI_MODEL).
export async function loadChatModel(opts?: {
  modelIdOverride?: string;
}): Promise<LanguageModel> {
  const cfg = getProviderConfig("chat");
  const allowed = cfg.models.map((m) => m.trim()).filter(Boolean);
  const override = opts?.modelIdOverride?.trim();
  const modelId =
    override && allowed.includes(override) ? override : allowed[0];

  if (cfg.apiUrl && cfg.apiKey && modelId) {
    const input: ChatModelInput = {
      baseURL: cfg.apiUrl.trim(),
      apiKey: cfg.apiKey,
      modelId,
    };
    return buildChatModel(input);
  }

  return buildChatModelFromEnv();
}

// Resolve the image ImageModel for a request. There is no env fallback for
// images — if Settings → Image AI is empty, this throws so the caller can
// surface a clear "configure image provider" error to the user.
export function loadImageModel(opts?: {
  modelIdOverride?: string;
}): { model: ImageModel; modelId: string } {
  const cfg = getProviderConfig("image");
  const allowed = cfg.models.map((m) => m.trim()).filter(Boolean);
  const override = opts?.modelIdOverride?.trim();
  const modelId =
    override && allowed.includes(override) ? override : allowed[0];

  if (!cfg.apiUrl || !cfg.apiKey || !modelId) {
    throw new Error(
      "Image provider is not configured. Open Settings → Image AI and add an API URL, key, and at least one model.",
    );
  }

  return {
    model: buildImageModel({
      baseURL: cfg.apiUrl.trim(),
      apiKey: cfg.apiKey,
      modelId,
    }),
    modelId,
  };
}
