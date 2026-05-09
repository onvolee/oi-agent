"use server";

import { getWorkspace, touchWorkspace } from "@/lib/db/workspaces";

export async function touchWorkspaceAction(id: string): Promise<void> {
  if (!getWorkspace(id)) return;
  touchWorkspace(id);
}
