import { generateId } from "ai";
import { getDb } from "./client";

export type Chat = {
  id: string;
  workspaceId: string;
  title: string | null;
  createdAt: number;
  updatedAt: number;
};

type Row = {
  id: string;
  workspace_id: string;
  title: string | null;
  created_at: number;
  updated_at: number;
};

const fromRow = (row: Row): Chat => ({
  id: row.id,
  workspaceId: row.workspace_id,
  title: row.title,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function listChatsInWorkspace(workspaceId: string): Chat[] {
  const rows = getDb()
    .prepare<[string], Row>(
      "SELECT * FROM chats WHERE workspace_id = ? ORDER BY updated_at DESC"
    )
    .all(workspaceId);
  return rows.map(fromRow);
}

export function getChat(id: string): Chat | null {
  const row = getDb()
    .prepare<[string], Row>("SELECT * FROM chats WHERE id = ?")
    .get(id);
  return row ? fromRow(row) : null;
}

export function createChat(args: {
  workspaceId: string;
  id?: string;
  title?: string | null;
}): Chat {
  const now = Date.now();
  const chat: Chat = {
    id: args.id ?? generateId(),
    workspaceId: args.workspaceId,
    title: args.title ?? null,
    createdAt: now,
    updatedAt: now,
  };

  getDb()
    .prepare(
      "INSERT INTO chats (id, workspace_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      chat.id,
      chat.workspaceId,
      chat.title,
      chat.createdAt,
      chat.updatedAt
    );

  return chat;
}

// Ensure a chat row exists with the given id; create it lazily on first
// message so "New chat" buttons that never get a send do not litter the DB.
export function ensureChat(args: {
  id: string;
  workspaceId: string;
  title?: string | null;
}): Chat {
  const existing = getChat(args.id);
  if (existing) return existing;
  return createChat(args);
}

export function touchChat(id: string): void {
  getDb()
    .prepare("UPDATE chats SET updated_at = ? WHERE id = ?")
    .run(Date.now(), id);
}

export function setChatTitle(id: string, title: string): void {
  getDb().prepare("UPDATE chats SET title = ? WHERE id = ?").run(title, id);
}

export function removeChat(id: string): void {
  getDb().prepare("DELETE FROM chats WHERE id = ?").run(id);
}
