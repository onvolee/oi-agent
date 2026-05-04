# CONTEXT

oi-agent is a single-user, local-first coding agent — "Claude Code in your browser." Bun monorepo with a Next.js 16 frontend and an AI SDK 6 `ToolLoopAgent` backend. Tools execute on the user's local machine via Node `fs` and `child_process`, so the entire app assumes server == user's machine == localhost. There is no auth, no multi-user model, no cloud component.

## Core terms

- **Workspace** — A directory on the user's disk that the agent operates inside. Identified by an absolute path (`root_path`). The user adds a workspace by pasting the absolute path into a dialog; no auto-discovery, no native picker, no `showDirectoryPicker`. A workspace owns many chats.

- **Chat** — One conversation thread, scoped to exactly one workspace (N:1). Has a `title` (lazily derived from the first user message), `created_at`, `updated_at`. Created lazily on first send — clicking "New chat" does not insert a row until the user actually sends something. Deleting a workspace cascades and removes its chats.

- **Message** — One turn within a chat. Has a `role` (`'user'` or `'assistant'`) and a `parts[]` array. `role` is the message author (human vs AI), not user identity — there is no user identity, since the app is single-user.

- **Part** — A typed element within `message.parts[]`. Possible types: `text`, `reasoning`, `tool-<name>` (one per agent tool — `tool-read_file`, `tool-bash`, `tool-write_file`, `tool-edit_file`, `tool-grep`, `tool-list_dir`). Stored as one JSON blob per message; never normalized into per-type tables. See [ADR 0001](./docs/adr/0001-message-parts-as-json-blob.md).

- **Tool** — An agent capability defined in `packages/agent/src/tools/`. Tools default their `cwd` to the active workspace's `root_path`, so the agent does not have to think about absolute paths.

- **Active workspace** — The workspace currently selected in the sidebar. Tools' default `cwd` is bound to it. Switching workspace = changing the URL and reloading the chat list.

## Storage

A single SQLite file at `~/.oi-agent/chat.db`, accessed via `bun:sqlite` directly (no ORM). The DB lives in the user's home directory, not the repo — survives `git clean -fdx` and project reinstall. Three tables: `workspaces`, `chats`, `messages`. See [ADR 0002](./docs/adr/0002-bun-sqlite-no-orm.md).

## Concurrency model

The user can have multiple chats running simultaneously — start a new chat while a previous one is still streaming, switch back, the old stream is still alive. This is implemented client-side as a `ChatRegistry` of long-lived chat instances mounted at app root (not unmounted on URL change). Server-side, `consumeStream` ensures the agent loop runs to completion even if the client disconnects, and `onFinish` persists the result.

Refreshing the browser loses live-stream visibility; the completed result is in the DB on next visit. Full resumable streams (replay buffer + `experimental_resume`) are explicitly out of scope. See [ADR 0003](./docs/adr/0003-no-resumable-streams.md).
