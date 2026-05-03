# Design system

The project follows the OpenCode-style **DESIGN.md** spec (Berkeley Mono / JetBrains Mono, warm cream `#fdfcfc` canvas, near-black `#201d1d` ink, 4px interactive radius, zero shadows). It is implemented as a **two-tier token system** that you MUST respect when building UI.

## Token layers

| File | Owns | Used by |
| ---- | ---- | ------- |
| `apps/web/src/app/globals.css` | shadcn standard tokens (`--background` `--primary` `--accent` `--muted` `--radius` `--shadow-*` `--font-sans`) — **values rebound to DESIGN.md palette, names unchanged** | Every shadcn component in `components/ui/*.tsx`, automatically |
| `apps/web/src/styles/design-tokens.css` | DESIGN.md-only extensions (`--ash` `--body` `--stone` `--charcoal` `--ink-deep` `--surface-card` `--surface-dark` `--surface-dark-elevated` `--hairline-strong` `--info*` `--warning*` `--success` `--danger-{hover,active}` `--spacing-section`) | Hand-written DESIGN.md-style components only |

`design-tokens.css` is imported from `globals.css`; both `@theme inline` blocks merge so all tokens are exposed as Tailwind utilities (`bg-ash`, `text-info`, `py-section`, etc.).

## Rules for new UI work

1. **Restyle existing shadcn component (Button, Card, Dialog, …)** → change the shadcn token VALUE in `globals.css`. **Never edit `components/ui/*.tsx`** — those files get overwritten on `shadcn add --overwrite` and they already inherit the right look via `bg-primary` / `border-input` / etc.
2. **Build a DESIGN.md-specific concept that shadcn doesn't have** (e.g., `[+]/[-]/[x]` ASCII list rows, the dark hero TUI mockup, a flat hairline-bordered Section) → create a NEW component under `components/design/`, using `design-tokens.css` tokens. Coexist with `components/ui/`, don't replace.
3. **Don't hijack `--accent` for DESIGN.md's "Accent" (Apple Blue).** shadcn's `--accent` is a hover-tint surface — touching it breaks DropdownMenu/Tabs/etc. Apple Blue lives in `design-tokens.css` as `--info` and is reserved for in-product TUI states only (DESIGN.md "Don't" #4). Marketing chrome stays monochrome.
4. **Font:** `--font-sans` is redirected to a mono stack (`Berkeley Mono` → `var(--font-jetbrains-mono)` → IBM Plex Mono → ui-monospace …). JetBrains Mono is loaded via `next/font/google` in `layout.tsx` and works out-of-the-box with `bun install`. All shadcn components automatically render in mono via `font-sans` inheritance.
5. **`shadcn/ui` and `ai-elements` ARE NOT in `tsconfig` include** (see `conventions.md`). Edits there will pass typecheck even if broken — verify by running the dev server.

## Decision shortcut

Before generating any UI: ask "is this a shadcn primitive or a DESIGN.md-specific composition?"

- **shadcn primitive** (Button/Input/Dialog/Card/Tabs/etc.) → import from `@/components/ui/*`, style via existing shadcn tokens, zero new code in `ui/`
- **DESIGN.md composition** (TUI mockup, ASCII list, install snippet pill, faux-terminal prompt row) → create in `components/design/`, reach for `design-tokens.css` tokens
