import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const DB_DIR = join(homedir(), ".oi-agent");
const DB_PATH = join(DB_DIR, "chat.db");

// Inlined to avoid runtime fs reads — Turbopack's SSR bundle mishandles
// `fileURLToPath(new URL("./schema.sql", import.meta.url))` with a strict
// instanceof URL check that fails on the bundled URL polyfill.
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS workspaces (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  root_path       TEXT NOT NULL UNIQUE,
  created_at      INTEGER NOT NULL,
  last_opened_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS chats (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title         TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chats_workspace_updated
  ON chats(workspace_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  chat_id     TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  parts       TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_chat_created
  ON messages(chat_id, created_at);

CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
`;

// Cache the connection on globalThis so HMR in `next dev` reuses it instead of
// opening a new handle on every module reload.
const globalForDb = globalThis as unknown as {
  __oiAgentDb?: Database.Database;
};

export function getDb(): Database.Database {
  if (!globalForDb.__oiAgentDb) {
    mkdirSync(DB_DIR, { recursive: true });
    const db = new Database(DB_PATH);

    // WAL gives concurrent readers while a write is in flight; foreign_keys is
    // off by default in SQLite and we rely on ON DELETE CASCADE.
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.pragma("busy_timeout = 5000");

    globalForDb.__oiAgentDb = db;
  }

  // Apply schema on every call so HMR-cached connections still pick up new
  // CREATE TABLE IF NOT EXISTS statements added since the connection opened.
  globalForDb.__oiAgentDb.exec(SCHEMA_SQL);
  return globalForDb.__oiAgentDb;
}
