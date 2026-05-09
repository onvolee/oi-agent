import {
  getWorkspace,
  removeWorkspace,
  renameWorkspace,
} from "@/lib/db/workspaces";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(
  req: Request,
  { params }: RouteContext
): Promise<Response> {
  const { id } = await params;

  if (!getWorkspace(id)) {
    return Response.json({ error: "Workspace not found" }, { status: 404 });
  }

  const body = (await req.json().catch(() => null)) as {
    name?: unknown;
  } | null;

  if (!body || typeof body.name !== "string" || body.name.trim().length === 0) {
    return Response.json(
      { error: "name is required (non-empty string)" },
      { status: 400 }
    );
  }

  renameWorkspace(id, body.name.trim());
  revalidatePath("/", "layout");
  return Response.json({ workspace: getWorkspace(id) });
}

export async function DELETE(
  _req: Request,
  { params }: RouteContext
): Promise<Response> {
  const { id } = await params;

  if (!getWorkspace(id)) {
    return Response.json({ error: "Workspace not found" }, { status: 404 });
  }

  removeWorkspace(id);
  revalidatePath("/", "layout");
  return new Response(null, { status: 204 });
}
