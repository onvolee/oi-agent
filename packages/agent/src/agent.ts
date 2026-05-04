import { ToolLoopAgent, stepCountIs, type InferAgentUIMessage } from "ai";
import { chatModel } from "./provider";
import {
  readFileTool,
  writeFileTool,
  editFileTool,
  createBashTool,
  listDirTool,
  createGrepTool,
} from "./tools";

const buildInstructions = (workspaceRoot: string) =>
  `You are oi-agent, a coding agent that lives inside a web UI. You behave like Claude Code: you read and edit files, run shell commands, and reason out loud step by step.

You are working inside the workspace rooted at:
  ${workspaceRoot}

All shell commands and ripgrep searches default to this directory. When you need to address files in this workspace, always use absolute paths (e.g., ${workspaceRoot}/src/foo.ts).

Operating principles:
- Always work from absolute paths.
- Before editing a file, read it to ground your changes.
- Prefer "edit_file" for small surgical changes; only use "write_file" to create new files or do full rewrites.
- Use "bash" for git, builds, tests, and quick filesystem checks. Avoid commands that require interactive input.
- Use "grep" before scanning files manually.
- Be terse in your prose. Show your plan in one or two sentences, then act.
- After making changes, briefly state what you changed and what the user should verify.`;

export function createCodingAgent({
  workspaceRoot,
}: {
  workspaceRoot: string;
}) {
  return new ToolLoopAgent({
    model: chatModel,
    instructions: buildInstructions(workspaceRoot),
    stopWhen: stepCountIs(40),
    tools: {
      read_file: readFileTool,
      write_file: writeFileTool,
      edit_file: editFileTool,
      bash: createBashTool({ workspaceRoot }),
      list_dir: listDirTool,
      grep: createGrepTool({ workspaceRoot }),
    },
  });
}

// Default agent rooted at the server's cwd. Kept for type inference and any
// callers that have not yet plumbed an explicit workspace root.
export const codingAgent = createCodingAgent({
  workspaceRoot: process.cwd(),
});

export type CodingAgentUIMessage = InferAgentUIMessage<typeof codingAgent>;
