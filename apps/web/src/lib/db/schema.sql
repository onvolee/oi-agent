-- Workspaces: directories on disk the agent operates inside.
-- root_path is absolute and unique (no duplicate workspace per directory).
CREATE TABLE IF NOT EXISTS workspaces (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  root_path       TEXT NOT NULL UNIQUE,
  created_at      INTEGER NOT NULL,
  last_opened_at  INTEGER NOT NULL
);

-- Chats: conversation threads scoped to exactly one workspace.
-- Created lazily — a row is inserted on first message, not on "New chat" click.
CREATE TABLE IF NOT EXISTS chats (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title         TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chats_workspace_updated
  ON chats(workspace_id, updated_at DESC);

-- Messages: turns within a chat.
-- parts is JSON.stringify(UIMessage.parts) — see ADR 0001 for why no normalization.
CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  chat_id     TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  parts       TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_chat_created
  ON messages(chat_id, created_at);
