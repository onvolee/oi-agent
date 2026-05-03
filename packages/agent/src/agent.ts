import { ToolLoopAgent, stepCountIs, type InferAgentUIMessage } from "ai";
import { chatModel } from "./provider";
import {
  readFileTool,
  writeFileTool,
  editFileTool,
  bashTool,
  listDirTool,
  grepTool,
} from "./tools";

const SYSTEM_INSTRUCTIONS = `You are oi-agent, a coding agent that lives inside a web UI. You behave like Claude Code: you read and edit files, run shell commands, and reason out loud step by step.

Operating principles:
- Always work from absolute paths.
- Before editing a file, read it to ground your changes.
- Prefer "edit_file" for small surgical changes; only use "write_file" to create new files or do full rewrites.
- Use "bash" for git, builds, tests, and quick filesystem checks. Avoid commands that require interactive input.
- Use "grep" before scanning files manually.
- Be terse in your prose. Show your plan in one or two sentences, then act.
- After making changes, briefly state what you changed and what the user should verify.`;

export const codingAgent = new ToolLoopAgent({
  model: chatModel,
  instructions: SYSTEM_INSTRUCTIONS,
  stopWhen: stepCountIs(40),
  tools: {
    read_file: readFileTool,
    write_file: writeFileTool,
    edit_file: editFileTool,
    bash: bashTool,
    list_dir: listDirTool,
    grep: grepTool,
  },
});

export type CodingAgentUIMessage = InferAgentUIMessage<typeof codingAgent>;
