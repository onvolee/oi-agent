# Bun runtime defaults

Default to using Bun instead of Node.js for any one-off scripts outside Next.js.

- `bun <file>` not `node <file>`
- `bun test` not `jest`/`vitest`
- `bun install` not `npm`/`pnpm`/`yarn install`
- `bunx <pkg>` not `npx <pkg>`
- Bun auto-loads `.env`, no `dotenv`.

## Exception: agent tools

For the agent's tools (`packages/agent/src/tools/*`) we deliberately use Node APIs (`node:fs/promises`, `node:child_process`) so the package is portable and runs under Next.js's Node runtime regardless of how the dev server is launched.
