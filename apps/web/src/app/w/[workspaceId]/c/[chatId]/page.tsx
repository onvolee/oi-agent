"use client";

import { ChatPane } from "@/components/chat/chat-pane";
import { useActiveWorkspace } from "@/components/chat/workspace-shell";
import { useEnsuredChat } from "@/lib/chat-registry";
import { Loader2Icon } from "lucide-react";
import { use } from "react";

export default function ChatPage({
  params,
}: {
  params: Promise<{ workspaceId: string; chatId: string }>;
}) {
  const { chatId } = use(params);
  const workspace = useActiveWorkspace();
  const { chat, error: historyError } = useEnsuredChat({
    chatId,
    workspaceId: workspace.id,
  });

  if (!chat) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center">
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <ChatPane
      chat={chat}
      workspaceId={workspace.id}
      workspaceName={workspace.name}
      workspaceRootPath={workspace.rootPath}
      historyError={historyError}
    />
  );
}
