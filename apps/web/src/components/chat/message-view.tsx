"use client";

import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import { ToolCall } from "@/components/ToolCall";
import type { CodingAgentUIMessage } from "@oi-agent/agent";

export function MessageView({ message }: { message: CodingAgentUIMessage }) {
  return (
    <Message from={message.role} className="!max-w-full">
      <MessageContent>
        {message.parts.map((part, i) => {
          const key = `${message.id}-${i}`;

          if (part.type === "text") {
            return <MessageResponse key={key}>{part.text}</MessageResponse>;
          }

          if (part.type === "reasoning") {
            return (
              <Reasoning
                key={key}
                isStreaming={
                  "state" in part ? part.state === "streaming" : false
                }
              >
                <ReasoningTrigger />
                <ReasoningContent>{part.text}</ReasoningContent>
              </Reasoning>
            );
          }

          if (part.type.startsWith("tool-")) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return <ToolCall key={key} part={part as any} />;
          }

          return null;
        })}
      </MessageContent>
    </Message>
  );
}
