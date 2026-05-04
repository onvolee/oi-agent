# ADR 0001: Store message `parts` as a JSON blob, not normalized

**Date:** 2026-05-04
**Status:** Accepted

## Context

A `UIMessage.parts[]` is a heterogeneous array. Each element has a different shape depending on `type`:

- `text` — `{ text }`
- `reasoning` — `{ text, state }`
- `tool-read_file` — `{ toolCallId, state, input: {path, offset, limit}, output }`
- `tool-bash` — `{ toolCallId, state, input: {command, cwd, timeoutMs}, output: {stdout, stderr, exitCode} }`
- ...one shape per registered tool, plus future part types AI SDK may add (approval, metadata, etc.)

We had to decide how to store these in SQLite.

## Decision

Store `parts` as a single TEXT column containing `JSON.stringify(parts)`. One row per message in the `messages` table. No per-part-type tables.

```sql
messages (
  id          TEXT PRIMARY KEY,
  chat_id     TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role        TEXT NOT NULL,            -- 'user' | 'assistant'
  parts       TEXT NOT NULL,            -- JSON.stringify(UIMessage.parts)
  created_at  INTEGER NOT NULL
);
```

## Alternatives considered

**Normalize into one table per part type** — `text_parts`, `reasoning_parts`, `tool_bash_parts`, `tool_read_file_parts`, etc. Each part shape gets its own typed columns; a `position` column preserves order within a message.

## Consequences

**Wins**

- Adding a new tool requires zero schema changes — agent registers `tool-foo` and persistence picks it up automatically
- Single INSERT per message, single SELECT to load a chat
- Tracks the AI SDK's `UIMessage` type evolution for free (e.g. new `state`, approval, metadata fields)
- Array order is preserved by JSON, no `position` column to maintain

**Losses**

- Cannot use SQL to query inside a part — e.g. "find all bash calls with `exitCode != 0` across chats"

**Why we accept the loss:** the app's only query patterns are (a) list chats in a workspace and (b) load all messages for one chat. There is no reporting, analytics, or cross-chat search use case. A theoretical future need can be served by an ETL job or full-text index without changing the storage model.
