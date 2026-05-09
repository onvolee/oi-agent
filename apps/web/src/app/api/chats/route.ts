import { createChat, listChatsInWorkspace } from "@/lib/db/chats";
import { getWorkspace } from "@/lib/db/workspaces";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

export function GET(req: Request): Response {
  const workspaceId = new URL(req.url).searchParams.get("workspaceId");
  if (!workspaceId) {
    return Response.json(
      { error: "workspaceId is required" },
      { status: 400 }
    );
  }

  if (!getWorkspace(workspaceId)) {
    return Response.json({ error: "Workspace not found" }, { status: 404 });
  }

  return Response.json({ chats: listChatsInWorkspace(workspaceId) });
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    workspaceId?: unknown;
    title?: unknown;
  } | null;

  if (!body || typeof body.workspaceId !== "string") {
    return Response.json(
      { error: "workspaceId is required (string)" },
      { status: 400 }
    );
  }

  if (!getWorkspace(body.workspaceId)) {
    return Response.json({ error: "Workspace not found" }, { status: 404 });
  }

  const title =
    typeof body.title === "string" && body.title.trim().length > 0
      ? body.title.trim()
      : null;

  const chat = createChat({ workspaceId: body.workspaceId, title });
  revalidatePath(`/w/${body.workspaceId}`, "layout");
  return Response.json({ chat }, { status: 201 });
}
