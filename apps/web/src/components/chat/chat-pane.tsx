"use client";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Composer } from "@/components/chat/composer";
import { MessageView } from "@/components/chat/message-view";
import { StatusDot } from "@/components/chat/status-dot";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useChatImageState, useChatModelId } from "@/lib/chat-registry";
import { useSettings } from "@/lib/settings";
import { useChat, type Chat } from "@ai-sdk/react";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import {
  AlertCircleIcon,
  CodeIcon,
  FileSearchIcon,
  GitBranchIcon,
  ImageIcon,
  RefreshCwIcon,
  SparklesIcon,
  TerminalIcon,
  XIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type ImageRouteResponse =
  | {
      ok: true;
      userMessage: CodingAgentUIMessage;
      assistantMessage: CodingAgentUIMessage;
    }
  | { ok: false; error: string };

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
  workspaceId,
  workspaceName,
  workspaceRootPath,
  historyError,
}: {
  chat: Chat<CodingAgentUIMessage>;
  workspaceId: string;
  workspaceName: string;
  workspaceRootPath: string;
  historyError?: Error | null;
}) {
  const router = useRouter();
  const {
    messages,
    sendMessage,
    setMessages,
    status,
    stop,
    error,
    clearError,
    regenerate,
  } = useChat<CodingAgentUIMessage>({ chat });
  const { view } = useSettings();
  const { modelId, setModelId } = useChatModelId(chat.id);
  const {
    mode: imageMode,
    busy: imageBusy,
    error: imageError,
    setMode: setImageMode,
    setBusy: setImageBusy,
    setError: setImageError,
  } = useChatImageState(chat.id);

  const hasMessages = messages.length > 0;
  const configuredModels = view?.chat.models ?? [];
  const imageModeAvailable = (view?.image.models ?? []).length > 0;

  // First transition into "streaming" means the server has accepted the body,
  // inserted the chat row, and started the response — safe to refresh the
  // sidebar's RSC tree so the new title shows up. Once per ChatPane mount.
  const refreshedOnFirstStream = useRef(false);
  useEffect(() => {
    if (!refreshedOnFirstStream.current && status === "streaming") {
      refreshedOnFirstStream.current = true;
      router.refresh();
    }
  }, [status, router]);

  const submitImage = async (prompt: string) => {
    setImageError(null);
    setImageBusy(true);
    const optimisticUserId = `optimistic-user-${Date.now()}`;
    const optimisticUser: CodingAgentUIMessage = {
      id: optimisticUserId,
      role: "user",
      parts: [{ type: "text", text: prompt }],
    };
    setMessages((prev) => [...prev, optimisticUser]);
    try {
      const res = await fetch("/api/chat/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: chat.id,
          workspaceId,
          prompt,
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | ImageRouteResponse
        | null;
      if (!res.ok || !json || json.ok === false) {
        const message =
          json && json.ok === false ? json.error : `HTTP ${res.status}`;
        throw new Error(message || "Image generation failed");
      }
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUserId),
        json.userMessage,
        json.assistantMessage,
      ]);
      // Server already revalidatePath'd the workspace layout; refresh now to
      // pull the new chat row / title into the sidebar.
      router.refresh();
    } catch (err) {
      setImageError(
        err instanceof Error ? err : new Error("Image generation failed"),
      );
    } finally {
      setImageBusy(false);
    }
  };

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);
    if (!(hasText || hasAttachments)) return;

    if (imageMode) {
      void submitImage(message.text ?? "");
      return;
    }

    sendMessage({
      text: message.text || "Sent with attachments",
      files: message.files,
    });
  };

  const handleStarter = (prompt: string) => {
    if (imageMode) {
      void submitImage(prompt);
      return;
    }
    sendMessage({ text: prompt });
  };

  const composerStatus = imageMode
    ? imageBusy
      ? ("submitted" as const)
      : ("ready" as const)
    : status;
  const visibleError = imageMode ? imageError : (error ?? null);
  const dismissError = () => {
    if (imageMode) setImageError(null);
    else clearError();
  };
  const retryError = () => {
    if (imageMode) {
      setImageError(null);
      const lastUser = [...messages].reverse().find((m) => m.role === "user");
      const text = lastUser
        ? lastUser.parts
            .filter((p): p is { type: "text"; text: string } =>
              p.type === "text",
            )
            .map((p) => p.text)
            .join("\n")
        : "";
      if (text) void submitImage(text);
      return;
    }
    clearError();
    void regenerate();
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

      {historyError && (
        <div
          role="alert"
          className="flex shrink-0 items-start gap-2 border-destructive/30 border-b bg-destructive/5 px-3 py-2 text-destructive text-xs sm:px-4"
        >
          <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
          <p className="min-w-0 flex-1">
            Couldn&rsquo;t load the previous messages for this chat (
            {historyError.message}). You can still send a new message.
          </p>
        </div>
      )}

      {hasMessages ? (
        <>
          <Conversation className="min-h-0 flex-1">
            <ConversationContent className="mx-auto w-full max-w-3xl px-4 sm:px-6">
              {messages.map((m) => (
                <MessageView key={m.id} message={m} />
              ))}
              {imageBusy && <ImagePendingMessage />}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:px-6 sm:pb-4">
            {visibleError && (
              <ChatErrorBanner
                error={visibleError}
                imageMode={imageMode}
                onRetry={retryError}
                onDismiss={dismissError}
              />
            )}
            <Composer
              status={composerStatus}
              onSubmit={handleSubmit}
              onStop={stop}
              className="rounded-2xl shadow-sm [&>[data-slot=input-group]]:rounded-2xl"
              models={configuredModels}
              modelId={modelId}
              onModelChange={setModelId}
              imageMode={imageMode}
              onImageModeChange={setImageMode}
              imageModeAvailable={imageModeAvailable}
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

            {visibleError && (
              <ChatErrorBanner
                error={visibleError}
                imageMode={imageMode}
                onRetry={retryError}
                onDismiss={dismissError}
              />
            )}
            <Composer
              status={composerStatus}
              onSubmit={handleSubmit}
              onStop={stop}
              className="rounded-2xl shadow-sm [&>[data-slot=input-group]]:rounded-2xl"
              models={configuredModels}
              modelId={modelId}
              onModelChange={setModelId}
              imageMode={imageMode}
              onImageModeChange={setImageMode}
              imageModeAvailable={imageModeAvailable}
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

function ImagePendingMessage() {
  return (
    <div className="flex w-full items-start gap-3">
      <Avatar className="mt-0.5">
        <AvatarFallback className="bg-primary text-primary-foreground">
          <SparklesIcon className="size-4" />
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-lg border bg-muted">
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted via-muted-foreground/10 to-muted" />
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon className="size-8 text-muted-foreground/50" />
          </div>
        </div>
        <Shimmer className="text-muted-foreground text-xs">
          Generating image…
        </Shimmer>
      </div>
    </div>
  );
}

function ChatErrorBanner({
  error,
  imageMode = false,
  onRetry,
  onDismiss,
}: {
  error: Error;
  imageMode?: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-2 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-destructive text-sm"
    >
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {imageMode ? "Image generation failed" : "Chat request failed"}
        </p>
        <p className="mt-0.5 break-words text-destructive/80 text-xs">
          {error.message || "Unknown error"}
        </p>
        <p className="mt-1 text-destructive/70 text-[11px]">
          {imageMode
            ? "Check Settings → Image AI: API URL, key, and the first model id must work with this provider."
            : (
              <>
                Check Settings → Chat AI: API URL needs the correct path (often
                ending in <code className="font-mono">/v1</code>) and the model
                id must exist on this provider.
              </>
            )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          size="xs"
          variant="ghost"
          onClick={onRetry}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <RefreshCwIcon />
          Retry
        </Button>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <XIcon />
        </Button>
      </div>
    </div>
  );
}
