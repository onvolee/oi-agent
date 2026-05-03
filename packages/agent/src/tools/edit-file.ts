import { tool, type UIToolInvocation } from "ai";
import { z } from "zod";
import { readFile, writeFile, stat } from "node:fs/promises";

export const editFileTool = tool({
  description:
    "Replace exact text in a file. The oldString must appear exactly once unless replaceAll is true. Use this for surgical edits instead of rewriting whole files.",
  inputSchema: z.object({
    path: z.string().describe("Absolute path to the file to edit"),
    oldString: z.string().describe("The exact text to replace"),
    newString: z.string().describe("The replacement text"),
    replaceAll: z
      .boolean()
      .optional()
      .describe("Replace every occurrence instead of requiring uniqueness"),
  }),
  execute: async ({ path, oldString, newString, replaceAll = false }) => {
    try {
      await stat(path);
    } catch {
      return { ok: false as const, error: `File not found: ${path}` };
    }
    const original = await readFile(path, "utf8");
    const occurrences = original.split(oldString).length - 1;
    if (occurrences === 0) {
      return { ok: false as const, error: "oldString not found in file" };
    }
    if (occurrences > 1 && !replaceAll) {
      return {
        ok: false as const,
        error: `oldString matched ${occurrences} times — make it more specific or set replaceAll: true`,
      };
    }
    const updated = replaceAll
      ? original.split(oldString).join(newString)
      : original.replace(oldString, newString);
    await writeFile(path, updated, "utf8");
    return {
      ok: true as const,
      path,
      replacements: replaceAll ? occurrences : 1,
    };
  },
});

export type EditFileToolInvocation = UIToolInvocation<typeof editFileTool>;
