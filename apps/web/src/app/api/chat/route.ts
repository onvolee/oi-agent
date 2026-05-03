import { codingAgent, type CodingAgentUIMessage } from "@oi-agent/agent";
import { createAgentUIStreamResponse } from "ai";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  const { messages } = (await req.json()) as {
    messages: CodingAgentUIMessage[];
  };

  return createAgentUIStreamResponse({
    agent: codingAgent,
    uiMessages: messages,
  });
}
