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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import { SparklesIcon, UserIcon } from "lucide-react";

export function MessageView({ message }: { message: CodingAgentUIMessage }) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex w-full items-start gap-3",
        isUser && "flex-row-reverse"
      )}
    >
      <Avatar className="mt-0.5">
        <AvatarFallback
          className={
            isUser
              ? "bg-muted text-muted-foreground"
              : "bg-primary text-primary-foreground"
          }
        >
          {isUser ? (
            <UserIcon className="size-4" />
          ) : (
            <SparklesIcon className="size-4" />
          )}
        </AvatarFallback>
      </Avatar>
      <Message from={message.role} className="min-w-0 flex-1 !max-w-full">
        <MessageContent className={isUser ? undefined : "w-full"}>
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

            if (part.type === "file") {
              if (part.mediaType.startsWith("image/")) {
                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={key}
                    src={part.url}
                    alt={part.filename ?? "Generated image"}
                    loading="lazy"
                    decoding="async"
                    className="aspect-square w-full max-w-sm rounded-lg border bg-muted object-cover"
                  />
                );
              }
              return (
                <a
                  key={key}
                  href={part.url}
                  download={part.filename}
                  className="text-sm underline"
                >
                  {part.filename ?? "Download file"}
                </a>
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
    </div>
  );
}
