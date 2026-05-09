"use client";

import { touchWorkspaceAction } from "@/app/_actions/workspaces";
import { AppSidebar } from "@/components/chat/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { Chat } from "@/lib/db/chats";
import type { Workspace } from "@/lib/db/workspaces";
import { useParams } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";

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

  // Bump last_opened_at once per workspace navigation. Kept out of the layout
  // so server-side render stays side-effect-free.
  useEffect(() => {
    void touchWorkspaceAction(activeWorkspace.id);
  }, [activeWorkspace.id]);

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
