"use client";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import { Composer } from "@/components/chat/composer";
import { MessageView } from "@/components/chat/message-view";
import { StatusDot } from "@/components/chat/status-dot";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useChat, type Chat } from "@ai-sdk/react";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import {
  CodeIcon,
  FileSearchIcon,
  GitBranchIcon,
  SparklesIcon,
  TerminalIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";

const STARTER_PROMPTS: {
  icon: typeof CodeIcon;
  label: string;
  prompt: string;
}[] = [
  {
    icon: FileSearchIcon,
    label: "Summarize this file",
    prompt: "Read apps/web/src/app/page.tsx and summarize what it does",
  },
  {
    icon: GitBranchIcon,
    label: "Check git status",
    prompt: "Run `git status` and tell me what's changed",
  },
  {
    icon: TerminalIcon,
    label: "List the project",
    prompt: "List the top-level files and folders of this project",
  },
  {
    icon: CodeIcon,
    label: "Find TODOs",
    prompt:
      "Find every TODO or FIXME comment in the repo and group them by file",
  },
];

export function ChatPane({
  chat,
  workspaceName,
  workspaceRootPath,
}: {
  chat: Chat<CodingAgentUIMessage>;
  workspaceName: string;
  workspaceRootPath: string;
}) {
  const router = useRouter();
  const { messages, sendMessage, status, stop } =
    useChat<CodingAgentUIMessage>({ chat });

  const hasMessages = messages.length > 0;

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);
    if (!(hasText || hasAttachments)) return;

    const wasFirst = !hasMessages;
    sendMessage({
      text: message.text || "Sent with attachments",
      files: message.files,
    });
    // First message in a brand-new chat creates the row server-side; reload
    // server data so the sidebar's chat list picks it up.
    if (wasFirst) {
      // small delay to let the request reach the server before refreshing
      setTimeout(() => router.refresh(), 200);
    }
  };

  const handleStarter = (prompt: string) => {
    sendMessage({ text: prompt });
    if (!hasMessages) setTimeout(() => router.refresh(), 200);
  };

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 px-2 sm:gap-3 sm:px-4">
        <SidebarTrigger />
        <Separator
          orientation="vertical"
          className="h-5! self-center!"
        />
        <div className="flex min-w-0 flex-1 items-center gap-2 font-medium text-sm">
          <span className="truncate text-foreground">{workspaceName}</span>
          <span
            className="hidden truncate text-muted-foreground sm:inline"
            title={workspaceRootPath}
          >
            · {workspaceRootPath}
          </span>
        </div>
        <StatusDot status={status} />
      </header>

      {hasMessages ? (
        <>
          <Conversation className="min-h-0 flex-1">
            <ConversationContent className="mx-auto w-full max-w-3xl px-4 sm:px-6">
              {messages.map((m) => (
                <MessageView key={m.id} message={m} />
              ))}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:px-6 sm:pb-4">
            <Composer
              status={status}
              onSubmit={handleSubmit}
              onStop={stop}
              className="rounded-2xl shadow-sm [&>[data-slot=input-group]]:rounded-2xl"
            />
            <p className="mt-2 hidden text-center text-muted-foreground text-[11px] sm:block">
              oi-agent can read, write, and execute commands in your workspace.
            </p>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] sm:px-6 sm:pt-0 sm:pb-12">
          <div className="my-auto w-full max-w-2xl">
            <div className="mb-6 text-center sm:mb-8">
              <div className="mx-auto mb-4 flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:mb-5 sm:size-12">
                <SparklesIcon className="size-5 sm:size-6" />
              </div>
              <h1 className="font-serif text-2xl tracking-tight sm:text-4xl">
                What should we build today?
              </h1>
              <p className="mt-2 text-muted-foreground text-sm sm:mt-3">
                oi-agent can read your code, run shell commands, and edit files
                in {workspaceName}.
              </p>
            </div>

            <Composer
              status={status}
              onSubmit={handleSubmit}
              onStop={stop}
              className="rounded-2xl shadow-sm [&>[data-slot=input-group]]:rounded-2xl"
            />

            <div className="mt-4 grid gap-2 sm:mt-6 sm:grid-cols-2">
              {STARTER_PROMPTS.map(({ icon: Icon, label, prompt }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleStarter(prompt)}
                  className="group flex min-h-12 touch-manipulation items-start gap-3 rounded-xl border bg-background/50 p-3 text-left transition-colors hover:border-foreground/20 hover:bg-muted/60 active:bg-muted"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground group-hover:text-foreground">
                    <Icon className="size-4" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium text-sm">{label}</span>
                    <span className="line-clamp-2 text-muted-foreground text-xs">
                      {prompt}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
