"use client";

import { ChatPane } from "@/components/chat/chat-pane";
import { useActiveWorkspace } from "@/components/chat/workspace-shell";
import { useEnsuredChat } from "@/lib/chat-registry";
import { Loader2Icon } from "lucide-react";
import { useParams } from "next/navigation";

export default function ChatPage() {
  const workspace = useActiveWorkspace();
  const params = useParams<{ chatId: string }>();
  const chat = useEnsuredChat({
    chatId: params.chatId,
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
    />
  );
}
