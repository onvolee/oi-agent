"use client";

import { AppSidebar } from "@/components/chat/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { Chat } from "@/lib/db/chats";
import type { Workspace } from "@/lib/db/workspaces";
import { useParams } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";

const ActiveWorkspaceContext = createContext<Workspace | null>(null);

export function useActiveWorkspace(): Workspace {
  const ws = useContext(ActiveWorkspaceContext);
  if (!ws) {
    throw new Error(
      "useActiveWorkspace must be used inside a WorkspaceShell"
    );
  }
  return ws;
}

export function WorkspaceShell({
  workspaces,
  activeWorkspace,
  chats,
  children,
}: {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  chats: Chat[];
  children: ReactNode;
}) {
  const params = useParams<{ chatId?: string }>();

  return (
    <ActiveWorkspaceContext.Provider value={activeWorkspace}>
      <SidebarProvider className="h-dvh overflow-hidden">
        <AppSidebar
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          chats={chats}
          activeChatId={params.chatId}
        />

        <SidebarInset className="flex h-dvh min-w-0 flex-col">
          {children}
        </SidebarInset>
      </SidebarProvider>
    </ActiveWorkspaceContext.Provider>
  );
}
