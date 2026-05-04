import { listChatsInWorkspace } from "@/lib/db/chats";
import { generateId } from "ai";
import { redirect } from "next/navigation";

export default async function WorkspaceIndexPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  const chats = listChatsInWorkspace(workspaceId);

  // Send the user to the most recent chat, or to a fresh one if there are none.
  const target = chats[0]?.id ?? generateId();
  redirect(`/w/${workspaceId}/c/${target}`);
}
