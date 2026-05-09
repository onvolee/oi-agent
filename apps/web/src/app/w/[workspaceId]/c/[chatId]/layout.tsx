import { getChat } from "@/lib/db/chats";
import type { Metadata } from "next";
import type { ReactNode } from "react";

type RouteParams = { params: Promise<{ chatId: string }> };

export async function generateMetadata({
  params,
}: RouteParams): Promise<Metadata> {
  const { chatId } = await params;
  const chat = getChat(chatId);
  return {
    title: chat?.title ? `${chat.title} — oi-agent` : "New chat — oi-agent",
  };
}

export default function ChatLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
