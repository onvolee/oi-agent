import Database from "better-sqlite3";
import { mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DB_DIR = join(homedir(), ".oi-agent");
const DB_PATH = join(DB_DIR, "chat.db");
const SCHEMA_PATH = fileURLToPath(new URL("./schema.sql", import.meta.url));

// Cache the connection on globalThis so HMR in `next dev` reuses it instead of
// opening a new handle on every module reload.
const globalForDb = globalThis as unknown as {
  __oiAgentDb?: Database.Database;
};

export function getDb(): Database.Database {
  if (globalForDb.__oiAgentDb) {
    return globalForDb.__oiAgentDb;
  }

  mkdirSync(DB_DIR, { recursive: true });
  const db = new Database(DB_PATH);

  // WAL gives concurrent readers while a write is in flight; foreign_keys is
  // off by default in SQLite and we rely on ON DELETE CASCADE.
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  db.exec(readFileSync(SCHEMA_PATH, "utf8"));

  globalForDb.__oiAgentDb = db;
  return db;
}
