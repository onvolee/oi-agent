import { tool, type UIToolInvocation } from "ai";
import { z } from "zod";
import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

export const writeFileTool = tool({
  description:
    "Write content to a file, overwriting it if it exists. Creates parent directories if needed. Path must be absolute.",
  inputSchema: z.object({
    path: z.string().describe("Absolute path to write to"),
    content: z.string().describe("Full file content to write"),
  }),
  execute: async ({ path, content }) => {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, "utf8");
    const bytes = Buffer.byteLength(content, "utf8");
    return {
      ok: true as const,
      path,
      bytesWritten: bytes,
      lines: content.split("\n").length,
    };
  },
});

export type WriteFileToolInvocation = UIToolInvocation<typeof writeFileTool>;
