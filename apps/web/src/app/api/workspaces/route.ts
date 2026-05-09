import {
  addWorkspace,
  getWorkspaceByPath,
  listWorkspaces,
  type Workspace,
} from "@/lib/db/workspaces";
import { statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

export function GET(): Response {
  return Response.json({ workspaces: listWorkspaces() });
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    rootPath?: unknown;
    name?: unknown;
  } | null;

  if (!body || typeof body.rootPath !== "string") {
    return badRequest("rootPath is required (string)");
  }

  const expanded = expandHome(body.rootPath.trim());
  if (!isAbsolute(expanded)) {
    return badRequest("rootPath must be an absolute path");
  }

  const rootPath = resolve(expanded);

  let stat: ReturnType<typeof statSync>;
  try {
    stat = statSync(rootPath);
  } catch {
    return badRequest(`Path does not exist: ${rootPath}`);
  }

  if (!stat.isDirectory()) {
    return badRequest(`Path is not a directory: ${rootPath}`);
  }

  const existing = getWorkspaceByPath(rootPath);
  if (existing) {
    return Response.json({ workspace: existing }, { status: 200 });
  }

  const name =
    typeof body.name === "string" && body.name.trim().length > 0
      ? body.name.trim()
      : undefined;

  const workspace: Workspace = addWorkspace({ rootPath, name });
  // New workspace shows up in every layout's workspace switcher.
  revalidatePath("/", "layout");
  return Response.json({ workspace }, { status: 201 });
}

const badRequest = (message: string) =>
  Response.json({ error: message }, { status: 400 });

const expandHome = (p: string): string => {
  if (p === "~") return homedir();
  if (p.startsWith("~/")) return join(homedir(), p.slice(2));
  return p;
};
