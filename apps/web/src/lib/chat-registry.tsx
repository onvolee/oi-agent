"use client";

import { Chat } from "@ai-sdk/react";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import { DefaultChatTransport } from "ai";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ChatInstance = Chat<CodingAgentUIMessage>;

type Registry = {
  has: (chatId: string) => boolean;
  get: (chatId: string) => ChatInstance | undefined;
  create: (
    chatId: string,
    opts: { workspaceId: string; messages: CodingAgentUIMessage[] }
  ) => ChatInstance;
  drop: (chatId: string) => void;
};

const RegistryContext = createContext<Registry | null>(null);

const buildChat = ({
  chatId,
  workspaceId,
  messages,
}: {
  chatId: string;
  workspaceId: string;
  messages: CodingAgentUIMessage[];
}): ChatInstance =>
  new Chat<CodingAgentUIMessage>({
    id: chatId,
    messages,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      // Send only the new user message + chatId + workspaceId. Server
      // reconstructs the full history from the DB.
      prepareSendMessagesRequest: ({ messages: msgs, id }) => ({
        body: {
          chatId: id,
          workspaceId,
          message: msgs[msgs.length - 1],
        },
      }),
    }),
  });

export function ChatRegistryProvider({ children }: { children: ReactNode }) {
  // Single Map for the lifetime of the app. Chat instances inside keep their
  // streaming subscriptions alive across URL navigation, so switching to a
  // different chat and back resumes the same in-flight state.
  const mapRef = useRef<Map<string, ChatInstance>>(new Map());

  const value: Registry = {
    has: (chatId) => mapRef.current.has(chatId),
    get: (chatId) => mapRef.current.get(chatId),
    create: (chatId, opts) => {
      const existing = mapRef.current.get(chatId);
      if (existing) return existing;
      const chat = buildChat({ chatId, ...opts });
      mapRef.current.set(chatId, chat);
      return chat;
    },
    drop: (chatId) => {
      mapRef.current.delete(chatId);
    },
  };

  return (
    <RegistryContext.Provider value={value}>
      {children}
    </RegistryContext.Provider>
  );
}

export function useChatRegistry(): Registry {
  const ctx = useContext(RegistryContext);
  if (!ctx) {
    throw new Error(
      "useChatRegistry must be used within <ChatRegistryProvider>"
    );
  }
  return ctx;
}

// Returns the long-lived Chat instance for chatId. On first access, fetches
// the message history from the API and creates the instance. While the fetch
// is pending, returns null — caller should render a loading state.
export function useEnsuredChat({
  chatId,
  workspaceId,
}: {
  chatId: string;
  workspaceId: string;
}): ChatInstance | null {
  const registry = useChatRegistry();
  const [chat, setChat] = useState<ChatInstance | null>(
    () => registry.get(chatId) ?? null
  );

  useEffect(() => {
    if (chat && chat.id === chatId) return;

    const cached = registry.get(chatId);
    if (cached) {
      setChat(cached);
      return;
    }

    let cancelled = false;
    fetch(`/api/chats/${encodeURIComponent(chatId)}/messages`)
      .then((res) => res.json() as Promise<{ messages: CodingAgentUIMessage[] }>)
      .then(({ messages }) => {
        if (cancelled) return;
        setChat(registry.create(chatId, { workspaceId, messages }));
      })
      .catch(() => {
        if (cancelled) return;
        // Fallback to an empty-history instance so the user can still send.
        setChat(registry.create(chatId, { workspaceId, messages: [] }));
      });

    return () => {
      cancelled = true;
    };
  }, [chatId, workspaceId, chat, registry]);

  return chat;
}
