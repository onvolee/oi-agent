import { devToolsMiddleware } from "@ai-sdk/devtools";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { wrapLanguageModel } from "ai";

const baseURL = process.env.OPENAI_BASE_URL;
const apiKey = process.env.OPENAI_API_KEY;
const modelId = process.env.OPENAI_MODEL ?? "gpt-4o";

if (!baseURL) {
  throw new Error(
    "OPENAI_BASE_URL is not set. Define it in .env.local — e.g. https://your-host.example.com/v1",
  );
}
if (!apiKey) {
  throw new Error("OPENAI_API_KEY is not set. Define it in .env.local.");
}

const provider = createOpenAICompatible({
  name: "custom",
  baseURL,
  apiKey,
  includeUsage: true,
});

const baseModel = provider(modelId);

export const chatModel =
  process.env.NODE_ENV === "production"
    ? baseModel
    : wrapLanguageModel({
        model: baseModel,
        middleware: devToolsMiddleware(),
      });

export const chatModelId = modelId;
