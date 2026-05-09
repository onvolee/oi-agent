"use server";

import { getChat, removeChat } from "@/lib/db/chats";
import { revalidatePath } from "next/cache";

export async function deleteChatAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const chat = getChat(id);
  if (!chat) return { ok: false, error: "Chat not found" };

  removeChat(id);
  revalidatePath(`/w/${chat.workspaceId}`, "layout");
  return { ok: true };
}
