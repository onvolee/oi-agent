# Stack & build

## Tech stack

- **Runtime / package manager**: Bun 1.3, Node.js 24 types
- **Web framework**: Next.js 16 (App Router, Turbopack)
- **AI**: AI SDK 6 (`ToolLoopAgent`) over a custom OpenAI-compatible endpoint via `@ai-sdk/openai-compatible`
- **UI**: AI Elements + shadcn/ui + Tailwind v4 + React 19
- **Client**: `@ai-sdk/react`'s `useChat<CodingAgentUIMessage>` over `DefaultChatTransport`

## Workspaces

Root `package.json` declares `workspaces: ["apps/*", "packages/*"]`. Use `workspace:*` for internal deps (`@oi-agent/agent`).

## Scripts

```bash
bun install
bun run dev         # next dev --turbo (apps/web) on http://localhost:3000
bun run typecheck   # tsc --noEmit in both packages
```

Tailwind/shadcn CLI runs from `apps/web/` (where `components.json` lives).
