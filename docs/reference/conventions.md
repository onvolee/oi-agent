# Conventions / gotchas learned

- **AI SDK versions**: `@ai-sdk/react` v3 depends on `ai@6`. Don't pin to `^2` (that pulls `ai@5` and TypeScript explodes from dual versions).
- **Tools must use `inputSchema`, not `parameters`** (renamed in AI SDK 5+).
- **`convertToModelMessages` and `agent.stream` are async** — `await` both, or use `createAgentUIStreamResponse({ agent, uiMessages })` which handles it.
- **Tailwind v4** uses the `@tailwindcss/postcss` PostCSS plugin and `@import "tailwindcss"` in CSS. No `tailwind.config.js`.
- **Next 16 quirks**: env vars load from `apps/web/.env.local` (not repo root). `transpilePackages` is required for the workspace `@oi-agent/agent` import.
- **Hydration**: keep `suppressHydrationWarning` on both `<html>` and `<body>` in `layout.tsx` — browser extensions like Grammarly inject attributes onto `<body>`.
- **PromptInputTextarea is uncontrolled**. Don't wire `value` / `onChange` — the wrapping `<PromptInput>` reads the textarea via the form's `name="message"` field, calls `onSubmit({ text, files })`, then resets the form. Adding external `useState` blocks typing.
- **Vendored AI Elements have type drift** with current `@base-ui/react`. We exclude `src/components/ai-elements` and `src/components/ui` from `tsconfig` `include` and added `// @ts-nocheck` to `prompt-input.tsx` (the only one transitively imported with errors).
