"use client";

import {
  Attachment,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
} from "@/components/ai-elements/attachments";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputFooter,
  PromptInputHeader,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import { ThemeToggle } from "@/components/theme-toggle";
import { ToolCall } from "@/components/ToolCall";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useChat } from "@ai-sdk/react";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import { DefaultChatTransport } from "ai";
import {
  CodeIcon,
  FileSearchIcon,
  GitBranchIcon,
  MessageSquarePlusIcon,
  SettingsIcon,
  SparklesIcon,
  TerminalIcon,
} from "lucide-react";

type ChatStatus = ReturnType<typeof useChat<CodingAgentUIMessage>>["status"];

const PromptInputAttachmentsDisplay = () => {
  const attachments = usePromptInputAttachments();

  if (attachments.files.length === 0) {
    return null;
  }

  return (
    <Attachments variant="inline">
      {attachments.files.map((attachment) => (
        <Attachment
          data={attachment}
          key={attachment.id}
          onRemove={() => attachments.remove(attachment.id)}
        >
          <AttachmentPreview />
          <AttachmentRemove />
        </Attachment>
      ))}
    </Attachments>
  );
};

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

const Composer = ({
  status,
  onSubmit,
  onStop,
  autoFocus,
  className,
}: {
  status: ChatStatus;
  onSubmit: (message: PromptInputMessage) => void;
  onStop: () => void;
  autoFocus?: boolean;
  className?: string;
}) => (
  <PromptInput
    onSubmit={onSubmit}
    globalDrop
    multiple
    accept="image/*,application/pdf,text/*,.md,.json,.csv,.log"
    className={className}
  >
    <PromptInputHeader>
      <PromptInputAttachmentsDisplay />
    </PromptInputHeader>
    <PromptInputBody>
      <PromptInputTextarea
        autoFocus={autoFocus}
        placeholder="Reply to oi-agent…"
      />
    </PromptInputBody>
    <PromptInputFooter>
      <PromptInputTools>
        <PromptInputActionMenu>
          <PromptInputActionMenuTrigger />
          <PromptInputActionMenuContent className="min-w-52">
            <PromptInputActionAddAttachments className="py-2" />
          </PromptInputActionMenuContent>
        </PromptInputActionMenu>
      </PromptInputTools>
      <PromptInputSubmit status={status} onStop={onStop} />
    </PromptInputFooter>
  </PromptInput>
);

const AppSidebar = ({
  onNewChat,
  hasMessages,
}: {
  onNewChat: () => void;
  hasMessages: boolean;
}) => (
  <Sidebar collapsible="icon">
    <SidebarHeader>
      <div className="flex items-center gap-2 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <SparklesIcon className="size-4" />
        </div>
        <span className="font-semibold text-sm tracking-tight group-data-[collapsible=icon]:hidden">
          oi-agent
        </span>
      </div>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="New chat"
                onClick={onNewChat}
                disabled={!hasMessages}
              >
                <MessageSquarePlusIcon />
                <span>New chat</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Recents</SidebarGroupLabel>
        <SidebarGroupContent>
          {hasMessages ? (
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Current chat" isActive>
                  <span className="truncate">Current chat</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          ) : (
            <div className="px-2 py-1 text-muted-foreground text-xs group-data-[collapsible=icon]:hidden">
              No conversations yet
            </div>
          )}
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Settings" disabled>
            <SettingsIcon />
            <span>Settings</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
      <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-0">
        <span className="text-muted-foreground text-xs group-data-[collapsible=icon]:hidden">
          Theme
        </span>
        <ThemeToggle />
      </div>
    </SidebarFooter>
  </Sidebar>
);

const renderMessageParts = (message: CodingAgentUIMessage) =>
  message.parts.map((part, i) => {
    const key = `${message.id}-${i}`;

    if (part.type === "text") {
      return <MessageResponse key={key}>{part.text}</MessageResponse>;
    }

    if (part.type === "reasoning") {
      return (
        <Reasoning
          key={key}
          isStreaming={"state" in part ? part.state === "streaming" : false}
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
  });

const StatusDot = ({ status }: { status: ChatStatus }) => {
  const isWorking = status === "streaming" || status === "submitted";
  const isError = status === "error";
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
      <span
        className={
          isWorking
            ? "size-1.5 animate-pulse rounded-full bg-emerald-500"
            : isError
              ? "size-1.5 rounded-full bg-red-500"
              : "size-1.5 rounded-full bg-muted-foreground/50"
        }
      />
      {isWorking ? "Working" : isError ? "Error" : "Idle"}
    </span>
  );
};

export default function ChatPage() {
  const { messages, status, sendMessage, setMessages, stop } =
    useChat<CodingAgentUIMessage>({
      transport: new DefaultChatTransport({ api: "/api/chat" }),
    });

  const hasMessages = messages.length > 0;

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);

    if (!(hasText || hasAttachments)) {
      return;
    }

    sendMessage({
      text: message.text || "Sent with attachments",
      files: message.files,
    });
  };

  const handleStarter = (prompt: string) => {
    sendMessage({ text: prompt });
  };

  return (
    <SidebarProvider className="h-dvh overflow-hidden">
      <AppSidebar onNewChat={() => setMessages([])} hasMessages={hasMessages} />

      <SidebarInset className="flex h-dvh min-w-0 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 px-2 sm:gap-3 sm:px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-5! self-center!" />
          <div className="flex min-w-0 flex-1 items-center gap-2 font-medium text-sm">
            <span className="truncate text-foreground">oi-agent</span>
            <span className="hidden text-muted-foreground sm:inline">·</span>
            <span className="hidden truncate text-muted-foreground sm:inline">
              workspace
            </span>
          </div>
          <StatusDot status={status} />
        </header>

        {hasMessages ? (
          <ActiveChat
            messages={messages}
            status={status}
            onSubmit={handleSubmit}
            onStop={stop}
          />
        ) : (
          <EmptyState
            status={status}
            onSubmit={handleSubmit}
            onStop={stop}
            onStarter={handleStarter}
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}

const EmptyState = ({
  status,
  onSubmit,
  onStop,
  onStarter,
}: {
  status: ChatStatus;
  onSubmit: (message: PromptInputMessage) => void;
  onStop: () => void;
  onStarter: (prompt: string) => void;
}) => (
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
          oi-agent can read your code, run shell commands, and edit files in
          this workspace.
        </p>
      </div>

      <Composer
        status={status}
        onSubmit={onSubmit}
        onStop={onStop}
        className="rounded-2xl shadow-sm [&>[data-slot=input-group]]:rounded-2xl"
      />

      <div className="mt-4 grid gap-2 sm:mt-6 sm:grid-cols-2">
        {STARTER_PROMPTS.map(({ icon: Icon, label, prompt }) => (
          <button
            key={label}
            type="button"
            onClick={() => onStarter(prompt)}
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
);

const ActiveChat = ({
  messages,
  status,
  onSubmit,
  onStop,
}: {
  messages: CodingAgentUIMessage[];
  status: ChatStatus;
  onSubmit: (message: PromptInputMessage) => void;
  onStop: () => void;
}) => (
  <>
    <Conversation className="min-h-0 flex-1">
      <ConversationContent className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        {messages.map((message) => (
          <Message from={message.role} key={message.id} className="!max-w-full">
            <MessageContent>{renderMessageParts(message)}</MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>

    <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:px-6 sm:pb-4">
      <Composer
        status={status}
        onSubmit={onSubmit}
        onStop={onStop}
        className="rounded-2xl shadow-sm [&>[data-slot=input-group]]:rounded-2xl"
      />
      <p className="mt-2 hidden text-center text-muted-foreground text-[11px] sm:block">
        oi-agent can read, write, and execute commands in your workspace.
      </p>
    </div>
  </>
);
