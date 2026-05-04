import { getChat, removeChat } from "@/lib/db/chats";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(
  _req: Request,
  { params }: RouteContext
): Promise<Response> {
  const { id } = await params;

  if (!getChat(id)) {
    return Response.json({ error: "Chat not found" }, { status: 404 });
  }

  removeChat(id);
  return new Response(null, { status: 204 });
}
