"use server";

import {
  addWorkspace,
  getWorkspace,
  getWorkspaceByPath,
  removeWorkspace,
  renameWorkspace,
  touchWorkspace,
  type Workspace,
} from "@/lib/db/workspaces";
import { revalidatePath } from "next/cache";
import { statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

export type AddWorkspaceResult =
  | { ok: true; workspace: Workspace }
  | { ok: false; error: string };

export async function touchWorkspaceAction(id: string): Promise<void> {
  if (!getWorkspace(id)) return;
  touchWorkspace(id);
}

// Validate + persist a workspace from a raw path string. Returns a
// discriminated result so callers (forms via useActionState, sidebar's quick
// add, onboarding) can render errors inline without throwing.
export async function addWorkspaceAction(
  rootPathInput: string,
  name?: string,
): Promise<AddWorkspaceResult> {
  const trimmed = rootPathInput.trim();
  if (!trimmed) return { ok: false, error: "rootPath is required" };

  const expanded = expandHome(trimmed);
  if (!isAbsolute(expanded)) {
    return { ok: false, error: "rootPath must be an absolute path" };
  }

  const rootPath = resolve(expanded);

  let stat: ReturnType<typeof statSync>;
  try {
    stat = statSync(rootPath);
  } catch {
    return { ok: false, error: `Path does not exist: ${rootPath}` };
  }

  if (!stat.isDirectory()) {
    return { ok: false, error: `Path is not a directory: ${rootPath}` };
  }

  const existing = getWorkspaceByPath(rootPath);
  if (existing) {
    return { ok: true, workspace: existing };
  }

  const trimmedName =
    typeof name === "string" && name.trim().length > 0
      ? name.trim()
      : undefined;

  const workspace = addWorkspace({ rootPath, name: trimmedName });
  revalidatePath("/", "layout");
  return { ok: true, workspace };
}

export async function renameWorkspaceAction(
  id: string,
  name: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!getWorkspace(id)) return { ok: false, error: "Workspace not found" };
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "name is required" };

  renameWorkspace(id, trimmed);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteWorkspaceAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!getWorkspace(id)) return { ok: false, error: "Workspace not found" };
  removeWorkspace(id);
  revalidatePath("/", "layout");
  return { ok: true };
}

const expandHome = (p: string): string => {
  if (p === "~") return homedir();
  if (p.startsWith("~/")) return join(homedir(), p.slice(2));
  return p;
};
