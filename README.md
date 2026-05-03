# oi-agent

A Claude Code-style coding agent with a web UI. Built as a Bun monorepo with the
AI SDK + AI Elements + Next.js 16.

## Stack

- **Runtime / package manager**: Bun 1.3 (Node.js 24 types)
- **Web framework**: Next.js 16 (App Router, Turbopack)
- **AI**: AI SDK 6 (`ToolLoopAgent`) over a custom OpenAI-compatible endpoint (`OPENAI_BASE_URL` + `OPENAI_API_KEY` + `OPENAI_MODEL`)
- **UI**: AI Elements + shadcn/ui + Tailwind v4 + React 19

## Layout

```
oi-agent/
├── apps/
│   └── web/            # Next.js 16 app — chat UI, /api/chat route
└── packages/
    └── agent/          # ToolLoopAgent + Claude-Code-style tools
        └── src/tools/  # read_file, write_file, edit_file, bash, list_dir, grep
```

## Setup

```bash
bun install
cp .env.example .env.local
# edit .env.local and set OPENAI_BASE_URL, OPENAI_API_KEY, OPENAI_MODEL
```

## Develop

```bash
bun run dev          # next dev --turbo on http://localhost:3000
bun run typecheck    # typecheck both packages
```

## Tools the agent can call

| Tool         | Purpose                                     |
| ------------ | ------------------------------------------- |
| `read_file`  | Read a file (with optional offset/limit)    |
| `write_file` | Create or overwrite a file                  |
| `edit_file`  | Surgical text replacement                   |
| `bash`       | Run a shell command (60s timeout)           |
| `list_dir`   | One-level directory listing                 |
| `grep`       | ripgrep across the repo                     |
