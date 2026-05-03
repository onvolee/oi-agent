import { tool, type UIToolInvocation } from "ai";
import { z } from "zod";
import { readFile, stat } from "node:fs/promises";

export const readFileTool = tool({
  description:
    "Read the contents of a file from the local filesystem. Returns the text content with line numbers. Path must be absolute.",
  inputSchema: z.object({
    path: z.string().describe("Absolute path to the file to read"),
    offset: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .describe("0-based line number to start from"),
    limit: z
      .number()
      .int()
      .positive()
      .optional()
      .describe("Maximum number of lines to return (default 2000)"),
  }),
  execute: async ({ path, offset = 0, limit = 2000 }) => {
    try {
      await stat(path);
    } catch {
      return { ok: false as const, error: `File not found: ${path}` };
    }
    const text = await readFile(path, "utf8");
    const allLines = text.split("\n");
    const slice = allLines.slice(offset, offset + limit);
    const numbered = slice
      .map((line: string, i: number) => `${String(offset + i + 1).padStart(5, " ")}\t${line}`)
      .join("\n");
    return {
      ok: true as const,
      path,
      totalLines: allLines.length,
      returnedLines: slice.length,
      content: numbered,
    };
  },
});

export type ReadFileToolInvocation = UIToolInvocation<typeof readFileTool>;
