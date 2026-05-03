---
description: Project overview and operational notes for oi-agent.
globs: "*"
alwaysApply: true
---

# oi-agent

A Claude Code-style coding agent with a web UI. Built as a Bun monorepo: Next.js 16 + AI SDK 6 + shadcn/ui + Tailwind v4 in `apps/web`, reusable agent in `packages/agent`.

## Reference docs (load on demand)

Read the relevant file with the `Read` tool before acting. Do not load all of them up front.

| Topic | File | Load when |
| ----- | ---- | --------- |
| Stack & build | `docs/reference/stack.md` | Adding deps, modifying `package.json`/workspace setup, running build commands, picking framework versions |
| Project layout | `docs/reference/layout.md` | Navigating the codebase, creating new top-level directories or files |
| Provider / env config | `docs/reference/provider-config.md` | Touching the AI endpoint, env vars, `packages/agent/src/provider.ts`, or Next.js env loading |
| Agent package | `docs/reference/agent.md` | Modifying `packages/agent/`, the chat API route, tool definitions, or `CodingAgentUIMessage` types |
| **Design system** | `docs/reference/design-system.md` | **MANDATORY before generating, styling, or restructuring any UI component** — defines the two-tier shadcn / DESIGN.md token system and the rules for `components/ui/` vs `components/design/` |
| Conventions / gotchas | `docs/reference/conventions.md` | Hitting unexpected behavior with AI SDK, Tailwind v4, hydration, `PromptInput`, or vendored AI Elements |
| Bun defaults | `docs/reference/bun.md` | Writing one-off scripts outside Next.js |
