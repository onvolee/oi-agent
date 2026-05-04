import { generateId } from "ai";
import { basename } from "node:path";
import { getDb } from "./client";

export type Workspace = {
  id: string;
  name: string;
  rootPath: string;
  createdAt: number;
  lastOpenedAt: number;
};

type Row = {
  id: string;
  name: string;
  root_path: string;
  created_at: number;
  last_opened_at: number;
};

const fromRow = (row: Row): Workspace => ({
  id: row.id,
  name: row.name,
  rootPath: row.root_path,
  createdAt: row.created_at,
  lastOpenedAt: row.last_opened_at,
});

export function listWorkspaces(): Workspace[] {
  const rows = getDb()
    .prepare<[], Row>(
      "SELECT * FROM workspaces ORDER BY last_opened_at DESC"
    )
    .all();
  return rows.map(fromRow);
}

export function getWorkspace(id: string): Workspace | null {
  const row = getDb()
    .prepare<[string], Row>("SELECT * FROM workspaces WHERE id = ?")
    .get(id);
  return row ? fromRow(row) : null;
}

export function getWorkspaceByPath(rootPath: string): Workspace | null {
  const row = getDb()
    .prepare<[string], Row>("SELECT * FROM workspaces WHERE root_path = ?")
    .get(rootPath);
  return row ? fromRow(row) : null;
}

export function addWorkspace(args: {
  rootPath: string;
  name?: string;
}): Workspace {
  const now = Date.now();
  const workspace: Workspace = {
    id: generateId(),
    name: args.name ?? basename(args.rootPath) ?? args.rootPath,
    rootPath: args.rootPath,
    createdAt: now,
    lastOpenedAt: now,
  };

  getDb()
    .prepare(
      "INSERT INTO workspaces (id, name, root_path, created_at, last_opened_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      workspace.id,
      workspace.name,
      workspace.rootPath,
      workspace.createdAt,
      workspace.lastOpenedAt
    );

  return workspace;
}

export function touchWorkspace(id: string): void {
  getDb()
    .prepare("UPDATE workspaces SET last_opened_at = ? WHERE id = ?")
    .run(Date.now(), id);
}

export function renameWorkspace(id: string, name: string): void {
  getDb().prepare("UPDATE workspaces SET name = ? WHERE id = ?").run(name, id);
}

export function removeWorkspace(id: string): void {
  getDb().prepare("DELETE FROM workspaces WHERE id = ?").run(id);
}
