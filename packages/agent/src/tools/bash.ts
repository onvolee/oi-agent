import { tool, type UIToolInvocation } from "ai";
import { z } from "zod";
import { spawn } from "node:child_process";

export function createBashTool({ workspaceRoot }: { workspaceRoot: string }) {
  return tool({
    description:
      "Execute a shell command and return stdout/stderr/exit code. Use for git, build, test, file system inspection. Avoid long-running processes — there is a 60s timeout.",
    inputSchema: z.object({
      command: z.string().describe("Shell command to execute"),
      cwd: z
        .string()
        .optional()
        .describe(
          "Working directory (absolute). Defaults to the active workspace root."
        ),
      timeoutMs: z
        .number()
        .int()
        .positive()
        .max(120_000)
        .optional()
        .describe("Timeout in milliseconds (default 60000, max 120000)"),
    }),
    execute: async ({ command, cwd, timeoutMs = 60_000 }) => {
      const finalCwd = cwd ?? workspaceRoot;
      return await new Promise<{
        command: string;
        exitCode: number | null;
        stdout: string;
        stderr: string;
      }>((resolve) => {
        const child = spawn("bash", ["-lc", command], { cwd: finalCwd });
        let stdout = "";
        let stderr = "";
        let timedOut = false;

        const timer = setTimeout(() => {
          timedOut = true;
          child.kill("SIGKILL");
        }, timeoutMs);

        child.stdout?.on("data", (chunk: Buffer) => {
          stdout += chunk.toString();
        });
        child.stderr?.on("data", (chunk: Buffer) => {
          stderr += chunk.toString();
        });

        child.on("close", (code: number | null) => {
          clearTimeout(timer);
          const truncate = (s: string, max = 20_000) =>
            s.length > max
              ? s.slice(0, max) + `\n…[truncated ${s.length - max} chars]`
              : s;
          resolve({
            command,
            exitCode: timedOut ? -1 : code,
            stdout: truncate(stdout) + (timedOut ? "\n[killed: timeout]" : ""),
            stderr: truncate(stderr),
          });
        });
      });
    },
  });
}

export type BashToolInvocation = UIToolInvocation<
  ReturnType<typeof createBashTool>
>;
