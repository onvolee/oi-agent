---
description: Project overview and operational notes for oi-agent.
globs: "*"
alwaysApply: true
---

# oi-agent

A Claude Code-style coding agent with a web UI. Built as a Bun monorepo.

## Stack

- **Runtime / package manager**: Bun 1.3, Node.js 24 types
- **Web framework**: Next.js 16 (App Router, Turbopack)
- **AI**: AI SDK 6 (`ToolLoopAgent`) over a custom OpenAI-compatible endpoint via `@ai-sdk/openai-compatible`
- **UI**: AI Elements + shadcn/ui + Tailwind v4 + React 19
- **Client**: `@ai-sdk/react`'s `useChat<CodingAgentUIMessage>` over `DefaultChatTransport`

## Layout

```
oi-agent/
├── apps/
│   └── web/                              Next.js 16 app
│       ├── next.config.ts                transpilePackages: ["@oi-agent/agent"]
│       ├── postcss.config.mjs            @tailwindcss/postcss (Tailwind v4)
│       ├── .env.local                    OPENAI_BASE_URL / OPENAI_API_KEY / OPENAI_MODEL
│       └── src/
│           ├── app/
│           │   ├── layout.tsx            <html><body suppressHydrationWarning>
│           │   ├── globals.css           Tailwind v4 + shadcn theme tokens
│           │   ├── page.tsx              Chat UI (client component)
│           │   └── api/chat/route.ts     POST → createAgentUIStreamResponse
│           ├── components/
│           │   ├── ai-elements/          Vendored AI Elements (Conversation, Message, PromptInput, Tool, Reasoning, …)
│           │   ├── ui/                   shadcn primitives
│           │   └── ToolCall.tsx          Renders typed tool-* parts using Tool/ToolHeader/ToolContent/ToolInput/ToolOutput
│           └── lib/utils.ts              cn() helper
└── packages/
    └── agent/                            Reusable agent
        └── src/
            ├── provider.ts               createOpenAICompatible({ baseURL, apiKey }) from env
            ├── agent.ts                  ToolLoopAgent — system prompt + 6 tools, stepCountIs(40)
            ├── tools/                    read_file, write_file, edit_file, bash, list_dir, grep
            └── index.ts                  exports codingAgent, CodingAgentUIMessage, chatModel, tools
```

## Workspaces

Root `package.json` declares `workspaces: ["apps/*", "packages/*"]`. Use `workspace:*` for internal deps (`@oi-agent/agent`).

## Scripts

```bash
bun install
bun run dev         # next dev --turbo (apps/web) on http://localhost:3000
bun run typecheck   # tsc --noEmit in both packages
```

Tailwind/shadcn CLI runs from `apps/web/` (where `components.json` lives).

## Provider config

Three env vars in `apps/web/.env.local`:

```
OPENAI_BASE_URL=https://your-host/v1
OPENAI_API_KEY=sk-...
OPENAI_MODEL=your-model-id
```

Important: the base URL must include `/v1` (or whatever path prefix the upstream uses) — the SDK appends `/chat/completions` directly to it.

`packages/agent/src/provider.ts` throws at module-import time if `OPENAI_BASE_URL` or `OPENAI_API_KEY` is unset, so the failure surfaces clearly the first time `/api/chat` is hit.

## Agent tools

| Tool         | Purpose                                                                  |
| ------------ | ------------------------------------------------------------------------ |
| `read_file`  | Read a file (offset/limit, returns line-numbered content)                |
| `write_file` | Create or overwrite a file (creates parent dirs)                         |
| `edit_file`  | Surgical text replacement (uniqueness-checked unless `replaceAll`)       |
| `bash`       | Run a shell command via `bash -lc`, 60s default timeout                  |
| `list_dir`   | One-level directory listing with type + size                             |
| `grep`       | ripgrep wrapper with glob/case-sensitivity/maxResults                    |

All tools use Node.js APIs (`node:fs/promises`, `node:child_process`) so they run under the Next.js Node runtime.

## Type safety

`packages/agent/src/agent.ts` exports `type CodingAgentUIMessage = InferAgentUIMessage<typeof codingAgent>`. The web app imports this type and parameterises `useChat<CodingAgentUIMessage>` so message parts are typed as `tool-read_file | tool-bash | …` with input/output narrowed by the tool's zod schema.

## Conventions / gotchas learned

- **AI SDK versions**: `@ai-sdk/react` v3 depends on `ai@6`. Don't pin to `^2` (that pulls `ai@5` and TypeScript explodes from dual versions).
- **Tools must use `inputSchema`, not `parameters`** (renamed in AI SDK 5+).
- **`convertToModelMessages` and `agent.stream` are async** — `await` both, or use `createAgentUIStreamResponse({ agent, uiMessages })` which handles it.
- **Tailwind v4** uses the `@tailwindcss/postcss` PostCSS plugin and `@import "tailwindcss"` in CSS. No `tailwind.config.js`.
- **Next 16 quirks**: env vars load from `apps/web/.env.local` (not repo root). `transpilePackages` is required for the workspace `@oi-agent/agent` import.
- **Hydration**: keep `suppressHydrationWarning` on both `<html>` and `<body>` in `layout.tsx` — browser extensions like Grammarly inject attributes onto `<body>`.
- **PromptInputTextarea is uncontrolled**. Don't wire `value` / `onChange` — the wrapping `<PromptInput>` reads the textarea via the form's `name="message"` field, calls `onSubmit({ text, files })`, then resets the form. Adding external `useState` blocks typing.
- **Vendored AI Elements have type drift** with current `@base-ui/react`. We exclude `src/components/ai-elements` and `src/components/ui` from `tsconfig` `include` and added `// @ts-nocheck` to `prompt-input.tsx` (the only one transitively imported with errors).

## Bun runtime defaults

(Original CLAUDE.md content — still applies for any one-off scripts outside Next.js)

Default to using Bun instead of Node.js.

- `bun <file>` not `node <file>`
- `bun test` not `jest`/`vitest`
- `bun install` not `npm`/`pnpm`/`yarn install`
- `bunx <pkg>` not `npx <pkg>`
- Bun auto-loads `.env`, no `dotenv`.

For the agent's tools we deliberately use Node APIs (`node:fs/promises`, `node:child_process`) so the package is portable and runs under Next.js's Node runtime regardless of how the dev server is launched.
