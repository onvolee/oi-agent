import { tool, type UIToolInvocation } from "ai";
import { z } from "zod";
import { spawn } from "node:child_process";

export function createGrepTool({ workspaceRoot }: { workspaceRoot: string }) {
  return tool({
    description:
      "Search file contents using ripgrep. Returns matching lines with file path and line number. Prefer this over scanning files manually.",
    inputSchema: z.object({
      pattern: z.string().describe("Regular expression to search for"),
      path: z
        .string()
        .optional()
        .describe(
          "Directory or file to search (absolute). Defaults to the active workspace root."
        ),
      glob: z
        .string()
        .optional()
        .describe("Glob filter, e.g. '*.ts' or '**/*.tsx'"),
      ignoreCase: z.boolean().optional().describe("Case-insensitive search"),
      maxResults: z
        .number()
        .int()
        .positive()
        .max(500)
        .optional()
        .describe("Maximum lines to return (default 200)"),
    }),
    execute: async ({
      pattern,
      path,
      glob,
      ignoreCase,
      maxResults = 200,
    }) => {
      const args: string[] = [
        "--line-number",
        "--no-heading",
        "--color",
        "never",
      ];
      if (ignoreCase) args.push("-i");
      if (glob) args.push("-g", glob);
      args.push("-m", String(Math.ceil(maxResults / 4)));
      args.push("--", pattern);
      if (path) args.push(path);

      return await new Promise<
        | {
            ok: true;
            pattern: string;
            matches: number;
            truncated: boolean;
            lines: string[];
          }
        | { ok: false; error: string }
      >((resolve) => {
        // cwd anchors ripgrep when no explicit path is passed.
        const child = spawn("rg", args, { cwd: workspaceRoot });
        let stdout = "";
        let stderr = "";
        child.stdout?.on("data", (c: Buffer) => (stdout += c.toString()));
        child.stderr?.on("data", (c: Buffer) => (stderr += c.toString()));
        child.on("close", (code: number | null) => {
          if (code !== 0 && code !== 1) {
            resolve({
              ok: false,
              error: stderr.trim() || `ripgrep exited with code ${code}`,
            });
            return;
          }
          const all = stdout.split("\n").filter(Boolean);
          const lines = all.slice(0, maxResults);
          resolve({
            ok: true,
            pattern,
            matches: lines.length,
            truncated: all.length > maxResults,
            lines,
          });
        });
        child.on("error", (err: Error) => {
          resolve({ ok: false, error: err.message });
        });
      });
    },
  });
}

export type GrepToolInvocation = UIToolInvocation<
  ReturnType<typeof createGrepTool>
>;
