import { getChat, removeChat } from "@/lib/db/chats";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(
  _req: Request,
  { params }: RouteContext
): Promise<Response> {
  const { id } = await params;

  const chat = getChat(id);
  if (!chat) {
    return Response.json({ error: "Chat not found" }, { status: 404 });
  }

  removeChat(id);
  revalidatePath(`/w/${chat.workspaceId}`, "layout");
  return new Response(null, { status: 204 });
}
