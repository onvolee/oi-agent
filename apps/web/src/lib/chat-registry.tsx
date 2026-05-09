"use client";

import { Chat } from "@ai-sdk/react";
import type { CodingAgentUIMessage } from "@oi-agent/agent";
import { DefaultChatTransport } from "ai";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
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

type ImageRequestState = {
  mode: boolean;
  busy: boolean;
  error: Error | null;
};

const EMPTY_IMAGE_STATE: ImageRequestState = {
  mode: false,
  busy: false,
  error: null,
};

// Per-chat image-generation state (toggle position, in-flight, last error).
// Lives outside the ChatPane component so that switching chats mid-request
// doesn't drop the loading indicator, the toggle position, or the error —
// the next mount reads the same store.
class ChatImageStateStore {
  private map = new Map<string, ImageRequestState>();
  private listenersByChat = new Map<string, Set<() => void>>();

  get(chatId: string): ImageRequestState {
    return this.map.get(chatId) ?? EMPTY_IMAGE_STATE;
  }

  set(chatId: string, next: Partial<ImageRequestState>): void {
    const merged = { ...this.get(chatId), ...next };
    if (!merged.mode && !merged.busy && merged.error === null) {
      this.map.delete(chatId);
    } else {
      this.map.set(chatId, merged);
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

type ChatStatus = "submitted" | "streaming" | "ready" | "error";

// Mirrors each Chat instance's status into a subscription-friendly map so
// non-mounted chat rows (the sidebar) can react to status changes without
// holding a useChat() reference. Populated in registry.create() via the
// Chat's ~registerStatusCallback hook.
class ChatStatusStore {
  private map = new Map<string, ChatStatus>();
  private listenersByChat = new Map<string, Set<() => void>>();

  get(chatId: string): ChatStatus | undefined {
    return this.map.get(chatId);
  }

  set(chatId: string, status: ChatStatus | null): void {
    if (status === null) {
      this.map.delete(chatId);
    } else {
      this.map.set(chatId, status);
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
  imageStateStore: ChatImageStateStore;
  chatStatusStore: ChatStatusStore;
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
  const imageStateStoreRef = useRef<ChatImageStateStore>(
    new ChatImageStateStore(),
  );
  const chatStatusStoreRef = useRef<ChatStatusStore>(new ChatStatusStore());

  // All four ref'd stores are stable for the provider's lifetime, so the
  // value object is too — memoize so consumers don't rerender on every parent
  // render.
  const value = useMemo<Registry>(
    () => ({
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
        chatStatusStoreRef.current.set(chatId, chat.status);
        chat["~registerStatusCallback"](() => {
          chatStatusStoreRef.current.set(chatId, chat.status);
        });
        return chat;
      },
      drop: (chatId) => {
        mapRef.current.delete(chatId);
        modelStoreRef.current.set(chatId, null);
        imageStateStoreRef.current.set(chatId, {
          mode: false,
          busy: false,
          error: null,
        });
        chatStatusStoreRef.current.set(chatId, null);
      },
      modelStore: modelStoreRef.current,
      imageStateStore: imageStateStoreRef.current,
      chatStatusStore: chatStatusStoreRef.current,
    }),
    [],
  );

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

// Reactively subscribe to per-chat image-generation state. The setters write
// through to the registry-owned store so an in-flight request initiated in one
// ChatPane mount can update the UI of a later remount of the same chat.
export function useChatImageState(chatId: string): {
  mode: boolean;
  busy: boolean;
  error: Error | null;
  setMode: (mode: boolean) => void;
  setBusy: (busy: boolean) => void;
  setError: (error: Error | null) => void;
} {
  const { imageStateStore } = useChatRegistry();

  const mode = useSyncExternalStore(
    (listener) => imageStateStore.subscribe(chatId, listener),
    () => imageStateStore.get(chatId).mode,
    () => false,
  );
  const busy = useSyncExternalStore(
    (listener) => imageStateStore.subscribe(chatId, listener),
    () => imageStateStore.get(chatId).busy,
    () => false,
  );
  const error = useSyncExternalStore(
    (listener) => imageStateStore.subscribe(chatId, listener),
    () => imageStateStore.get(chatId).error,
    () => null,
  );

  return {
    mode,
    busy,
    error,
    setMode: (next) => imageStateStore.set(chatId, { mode: next }),
    setBusy: (next) => imageStateStore.set(chatId, { busy: next }),
    setError: (next) => imageStateStore.set(chatId, { error: next }),
  };
}

// Returns true while a chat has an in-flight request — either text streaming
// from the AI SDK Chat instance or an image generation tracked in the image
// state store. Drives the sidebar's "still working" indicator on inactive
// chats.
export function useChatPending(chatId: string): boolean {
  const { imageStateStore, chatStatusStore } = useChatRegistry();

  const imageBusy = useSyncExternalStore(
    (listener) => imageStateStore.subscribe(chatId, listener),
    () => imageStateStore.get(chatId).busy,
    () => false,
  );
  const chatStatus = useSyncExternalStore(
    (listener) => chatStatusStore.subscribe(chatId, listener),
    () => chatStatusStore.get(chatId),
    () => undefined,
  );

  return (
    imageBusy || chatStatus === "submitted" || chatStatus === "streaming"
  );
}

// Returns the long-lived Chat instance for chatId. On first access, fetches
// the message history from the API and creates the instance. While the fetch
// is pending, `chat` is null — caller should render a loading state. If the
// fetch fails, `error` is set; we still create an empty-history instance so
// the user can keep sending messages, but the caller should surface the error
// so the user knows the prior history is missing.
export function useEnsuredChat({
  chatId,
  workspaceId,
}: {
  chatId: string;
  workspaceId: string;
}): { chat: ChatInstance | null; error: Error | null } {
  const registry = useChatRegistry();
  const [chat, setChat] = useState<ChatInstance | null>(
    () => registry.get(chatId) ?? null,
  );
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (chat && chat.id === chatId) return;

    const cached = registry.get(chatId);
    if (cached) {
      setChat(cached);
      setError(null);
      return;
    }

    let cancelled = false;
    fetch(`/api/chats/${encodeURIComponent(chatId)}/messages`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ messages: CodingAgentUIMessage[] }>;
      })
      .then(({ messages }) => {
        if (cancelled) return;
        setChat(registry.create(chatId, { workspaceId, messages }));
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err
            : new Error("Failed to load chat history"),
        );
        setChat(registry.create(chatId, { workspaceId, messages: [] }));
      });

    return () => {
      cancelled = true;
    };
  }, [chatId, workspaceId, chat, registry]);

  return { chat, error };
}
