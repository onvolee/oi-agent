import { tool, type UIToolInvocation } from "ai";
import { z } from "zod";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

export const listDirTool = tool({
  description:
    "List the entries in a directory (one level). Returns file vs. directory and size in bytes.",
  inputSchema: z.object({
    path: z.string().describe("Absolute path to a directory"),
  }),
  execute: async ({ path }) => {
    try {
      const names = await readdir(path);
      const entries = await Promise.all(
        names.map(async (name) => {
          const full = join(path, name);
          try {
            const s = await stat(full);
            return {
              name,
              type: s.isDirectory() ? ("directory" as const) : ("file" as const),
              size: s.isDirectory() ? null : s.size,
            };
          } catch {
            return { name, type: "unknown" as const, size: null };
          }
        }),
      );
      return { ok: true as const, path, entries };
    } catch (err) {
      return { ok: false as const, error: String((err as Error).message ?? err) };
    }
  },
});

export type ListDirToolInvocation = UIToolInvocation<typeof listDirTool>;
