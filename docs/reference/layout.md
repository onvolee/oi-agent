# Project layout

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
│           ├── styles/
│           │   └── design-tokens.css     DESIGN.md extension tokens (see design-system.md)
│           └── lib/utils.ts              cn() helper
├── docs/
│   └── reference/                        On-demand reference docs (indexed in CLAUDE.md)
└── packages/
    └── agent/                            Reusable agent
        └── src/
            ├── provider.ts               createOpenAICompatible({ baseURL, apiKey }) from env
            ├── agent.ts                  ToolLoopAgent — system prompt + 6 tools, stepCountIs(40)
            ├── tools/                    read_file, write_file, edit_file, bash, list_dir, grep
            └── index.ts                  exports codingAgent, CodingAgentUIMessage, chatModel, tools
```
