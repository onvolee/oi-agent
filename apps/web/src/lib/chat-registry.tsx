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
  useSyncExternalStore,
  type ReactNode,
} from "react";

type ChatInstance = Chat<CodingAgentUIMessage>;

const MODEL_STORAGE_PREFIX = "oi-agent.model:";

// Small per-chat model store. The Chat transport's body builder reads from
// here at request time, so updating the selection takes effect on the *next*
// message without rebuilding the Chat instance. Persists to localStorage so a
// page refresh keeps the picker on the same model per chat.
class ChatModelStore {
  private map = new Map<string, string>();
  private listenersByChat = new Map<string, Set<() => void>>();

  hydrate(chatId: string): void {
    if (this.map.has(chatId) || typeof window === "undefined") return;
    const stored = window.localStorage.getItem(
      `${MODEL_STORAGE_PREFIX}${chatId}`,
    );
    if (stored) this.map.set(chatId, stored);
  }

  get(chatId: string): string | undefined {
    return this.map.get(chatId);
  }

  set(chatId: string, modelId: string | null): void {
    if (modelId) {
      this.map.set(chatId, modelId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          `${MODEL_STORAGE_PREFIX}${chatId}`,
          modelId,
        );
      }
    } else {
      this.map.delete(chatId);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(`${MODEL_STORAGE_PREFIX}${chatId}`);
      }
    }
    this.listenersByChat.get(chatId)?.forEach((l) => l());
  }

  subscribe(chatId: string, listener: () => void): () => void {
    let set = this.listenersByChat.get(chatId);
    if (!set) {
      set = new Set();
      this.listenersByChat.set(chatId, set);
    }
    set.add(listener);
    return () => {
      set!.delete(listener);
    };
  }
}

type Registry = {
  has: (chatId: string) => boolean;
  get: (chatId: string) => ChatInstance | undefined;
  create: (
    chatId: string,
    opts: { workspaceId: string; messages: CodingAgentUIMessage[] }
  ) => ChatInstance;
  drop: (chatId: string) => void;
  modelStore: ChatModelStore;
};

const RegistryContext = createContext<Registry | null>(null);

const buildChat = ({
  chatId,
  workspaceId,
  messages,
  modelStore,
}: {
  chatId: string;
  workspaceId: string;
  messages: CodingAgentUIMessage[];
  modelStore: ChatModelStore;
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
          modelId: modelStore.get(id),
        },
      }),
    }),
  });

export function ChatRegistryProvider({ children }: { children: ReactNode }) {
  // Single Map for the lifetime of the app. Chat instances inside keep their
  // streaming subscriptions alive across URL navigation, so switching to a
  // different chat and back resumes the same in-flight state.
  const mapRef = useRef<Map<string, ChatInstance>>(new Map());
  const modelStoreRef = useRef<ChatModelStore>(new ChatModelStore());

  const value: Registry = {
    has: (chatId) => mapRef.current.has(chatId),
    get: (chatId) => mapRef.current.get(chatId),
    create: (chatId, opts) => {
      const existing = mapRef.current.get(chatId);
      if (existing) return existing;
      modelStoreRef.current.hydrate(chatId);
      const chat = buildChat({
        chatId,
        ...opts,
        modelStore: modelStoreRef.current,
      });
      mapRef.current.set(chatId, chat);
      return chat;
    },
    drop: (chatId) => {
      mapRef.current.delete(chatId);
      modelStoreRef.current.set(chatId, null);
    },
    modelStore: modelStoreRef.current,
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

// Reactively subscribe to the selected model id for a chat. Re-renders when
// any caller (current component or another instance) updates the selection.
export function useChatModelId(chatId: string): {
  modelId: string | undefined;
  setModelId: (modelId: string | null) => void;
} {
  const { modelStore } = useChatRegistry();

  const modelId = useSyncExternalStore(
    (listener) => modelStore.subscribe(chatId, listener),
    () => {
      modelStore.hydrate(chatId);
      return modelStore.get(chatId);
    },
    () => undefined,
  );

  return {
    modelId,
    setModelId: (id) => modelStore.set(chatId, id),
  };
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
