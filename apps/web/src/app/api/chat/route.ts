import { loadChatModel } from "@/lib/agent-provider";
import { ensureChat, getChat, setChatTitle, touchChat } from "@/lib/db/chats";
import { appendMessage, loadMessages } from "@/lib/db/messages";
import { getWorkspace, touchWorkspace } from "@/lib/db/workspaces";
import {
  createCodingAgent,
  type CodingAgentUIMessage,
} from "@oi-agent/agent";
import {
  consumeStream,
  createAgentUIStreamResponse,
  createIdGenerator,
} from "ai";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    chatId?: string;
    workspaceId?: string;
    message?: CodingAgentUIMessage;
    modelId?: string;
  } | null;

  if (
    !body ||
    typeof body.chatId !== "string" ||
    typeof body.workspaceId !== "string" ||
    !body.message ||
    typeof body.message.id !== "string"
  ) {
    return Response.json(
      { error: "chatId, workspaceId, and message are required" },
      { status: 400 }
    );
  }

  const workspace = getWorkspace(body.workspaceId);
  if (!workspace) {
    return Response.json({ error: "Workspace not found" }, { status: 404 });
  }

  ensureChat({ id: body.chatId, workspaceId: body.workspaceId });

  // Set the chat title from the first user message if it has not been set yet.
  const chat = getChat(body.chatId);
  if (chat && chat.title === null && body.message.role === "user") {
    const text = extractFirstText(body.message);
    if (text) setChatTitle(body.chatId, text.slice(0, 60));
  }

  // Persist the user message before streaming so a stream interruption never
  // loses what the user typed.
  appendMessage(body.chatId, body.message);
  touchChat(body.chatId);
  touchWorkspace(body.workspaceId);

  // Invalidate the workspace layout's cached sidebar/chat list so the next
  // RSC re-fetch picks up the new (or renamed) chat row.
  revalidatePath(`/w/${body.workspaceId}`, "layout");

  const history = loadMessages(body.chatId);
  const historyLength = history.length;

  let model;
  try {
    model = await loadChatModel({ modelIdOverride: body.modelId });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No chat provider configured.",
      },
      { status: 400 },
    );
  }

  const agent = createCodingAgent({
    workspaceRoot: workspace.rootPath,
    model,
  });
  const chatId = body.chatId;

  return createAgentUIStreamResponse({
    agent,
    uiMessages: history,
    originalMessages: history,
    generateMessageId: createIdGenerator({ prefix: "msg" }),
    onFinish: ({ messages: finalMessages }) => {
      // Persist whatever the agent appended on top of the original history —
      // the assistant turn parts (text, reasoning, tool-* calls).
      const newOnes = finalMessages.slice(historyLength);
      for (const m of newOnes) {
        appendMessage(chatId, m as CodingAgentUIMessage);
      }
      touchChat(chatId);
    },
    // Tee the SSE stream and consume it server-side so the agent loop runs to
    // completion even if the client disconnects (the "Z" half of the X+Z model
    // documented in ADR 0003).
    consumeSseStream: ({ stream }) => consumeStream({ stream }),
  });
}

function extractFirstText(msg: CodingAgentUIMessage): string {
  for (const part of msg.parts) {
    if (part.type === "text" && typeof part.text === "string") {
      return part.text.trim();
    }
  }
  return "";
}
