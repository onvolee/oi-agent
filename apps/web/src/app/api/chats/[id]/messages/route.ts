import { getChat } from "@/lib/db/chats";
import { loadMessages } from "@/lib/db/messages";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  _req: Request,
  { params }: RouteContext
): Promise<Response> {
  const { id } = await params;

  if (!getChat(id)) {
    // A chat URL the user navigated to before sending the first message has no
    // DB row yet. Return an empty list rather than 404 so the UI can render
    // the empty composer in this case.
    return Response.json({ messages: [] });
  }

  return Response.json({ messages: loadMessages(id) });
}
