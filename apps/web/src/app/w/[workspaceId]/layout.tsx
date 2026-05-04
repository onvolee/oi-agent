import { WorkspaceShell } from "@/components/chat/workspace-shell";
import { listChatsInWorkspace } from "@/lib/db/chats";
import {
  getWorkspace,
  listWorkspaces,
  touchWorkspace,
} from "@/lib/db/workspaces";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export default async function WorkspaceLayout({
  params,
  children,
}: {
  params: Promise<{ workspaceId: string }>;
  children: ReactNode;
}) {
  const { workspaceId } = await params;
  const activeWorkspace = getWorkspace(workspaceId);
  if (!activeWorkspace) notFound();

  touchWorkspace(workspaceId);

  const workspaces = listWorkspaces();
  const chats = listChatsInWorkspace(workspaceId);

  return (
    <WorkspaceShell
      workspaces={workspaces}
      activeWorkspace={activeWorkspace}
      chats={chats}
    >
      {children}
    </WorkspaceShell>
  );
}
