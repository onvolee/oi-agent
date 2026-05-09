import { loadImageModel } from "@/lib/agent-provider";
import { ensureChat, getChat, setChatTitle, touchChat } from "@/lib/db/chats";
import { appendMessage } from "@/lib/db/messages";
import { getWorkspace, touchWorkspace } from "@/lib/db/workspaces";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import { createIdGenerator, experimental_generateImage } from "ai";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const maxDuration = 120;

type ImageRequest = {
  chatId?: string;
  workspaceId?: string;
  prompt?: string;
  modelId?: string;
};

type ImageResponse =
  | {
      ok: true;
      userMessage: CodingAgentUIMessage;
      assistantMessage: CodingAgentUIMessage;
    }
  | { ok: false; error: string };

const generateMessageId = createIdGenerator({ prefix: "msg" });

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as ImageRequest | null;
  const prompt = body?.prompt?.trim() ?? "";

  if (
    !body ||
    typeof body.chatId !== "string" ||
    typeof body.workspaceId !== "string" ||
    !prompt
  ) {
    return Response.json(
      { ok: false, error: "chatId, workspaceId, and prompt are required" } satisfies ImageResponse,
      { status: 400 },
    );
  }

  const workspace = getWorkspace(body.workspaceId);
  if (!workspace) {
    return Response.json(
      { ok: false, error: "Workspace not found" } satisfies ImageResponse,
      { status: 404 },
    );
  }

  ensureChat({ id: body.chatId, workspaceId: body.workspaceId });

  // Persist the user prompt before invoking the model so an interrupted call
  // never loses what the user asked for.
  const userMessage: CodingAgentUIMessage = {
    id: generateMessageId(),
    role: "user",
    parts: [{ type: "text", text: prompt }],
  };
  appendMessage(body.chatId, userMessage);

  const chat = getChat(body.chatId);
  if (chat && chat.title === null) {
    setChatTitle(body.chatId, prompt.slice(0, 60));
  }

  let model: Awaited<ReturnType<typeof loadImageModel>>;
  try {
    model = loadImageModel({ modelIdOverride: body.modelId });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Image provider not configured",
      } satisfies ImageResponse,
      { status: 400 },
    );
  }

  try {
    const { image } = await experimental_generateImage({
      model: model.model,
      prompt,
      abortSignal: AbortSignal.timeout(90_000),
    });

    const assistantMessage: CodingAgentUIMessage = {
      id: generateMessageId(),
      role: "assistant",
      parts: [
        {
          type: "file",
          mediaType: image.mediaType,
          url: `data:${image.mediaType};base64,${image.base64}`,
        },
      ],
    };
    appendMessage(body.chatId, assistantMessage);
    touchChat(body.chatId);
    touchWorkspace(body.workspaceId);
    revalidatePath(`/w/${body.workspaceId}`, "layout");

    return Response.json({
      ok: true,
      userMessage,
      assistantMessage,
    } satisfies ImageResponse);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Image generation timed out after 90s"
          : err.message
        : "Unknown error";
    return Response.json(
      { ok: false, error: message } satisfies ImageResponse,
      { status: 502 },
    );
  }
}

export type { ImageResponse };
