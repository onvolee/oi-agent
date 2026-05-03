# Agent package

## Tools

| Tool         | Purpose                                                            |
| ------------ | ------------------------------------------------------------------ |
| `read_file`  | Read a file (offset/limit, returns line-numbered content)          |
| `write_file` | Create or overwrite a file (creates parent dirs)                   |
| `edit_file`  | Surgical text replacement (uniqueness-checked unless `replaceAll`) |
| `bash`       | Run a shell command via `bash -lc`, 60s default timeout            |
| `list_dir`   | One-level directory listing with type + size                       |
| `grep`       | ripgrep wrapper with glob/case-sensitivity/maxResults              |

All tools use Node.js APIs (`node:fs/promises`, `node:child_process`) so they run under the Next.js Node runtime.

Tools must use `inputSchema`, **not** `parameters` (renamed in AI SDK 5+).

## Type safety

`packages/agent/src/agent.ts` exports:

```ts
export type CodingAgentUIMessage = InferAgentUIMessage<typeof codingAgent>;
```

The web app imports this type and parameterises `useChat<CodingAgentUIMessage>` so message parts are typed as `tool-read_file | tool-bash | …` with input/output narrowed by each tool's zod schema.

## Streaming

`convertToModelMessages` and `agent.stream` are both async — `await` both, or use `createAgentUIStreamResponse({ agent, uiMessages })` which handles it.
