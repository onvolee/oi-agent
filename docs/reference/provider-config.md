# Provider config

Three env vars in `apps/web/.env.local`:

```
OPENAI_BASE_URL=https://your-host/v1
OPENAI_API_KEY=sk-...
OPENAI_MODEL=your-model-id
```

**Important**: the base URL must include `/v1` (or whatever path prefix the upstream uses) — the SDK appends `/chat/completions` directly to it.

`packages/agent/src/provider.ts` throws at module-import time if `OPENAI_BASE_URL` or `OPENAI_API_KEY` is unset, so the failure surfaces clearly the first time `/api/chat` is hit.

## Next 16 quirk

Env vars load from `apps/web/.env.local` (not repo root). `transpilePackages: ["@oi-agent/agent"]` in `next.config.ts` is required for the workspace import to resolve.
