export interface ChatMessageData {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface ChatSnapshotData {
  sessionId: string;
  messages: ChatMessageData[];
  suggestionsHidden: boolean;
}

const STORAGE_KEY = "netero-chat-state";

export const GREETING_MESSAGE: ChatMessageData = {
  id: "netero-assistant-greeting",
  role: "assistant",
  content:
    "Bonjour ! Je suis l'assistant NETERO. Posez-moi une question sur la plateforme, les boilerplates, les offres ou votre compte.",
};

const EMPTY_SNAPSHOT: ChatSnapshotData = {
  sessionId: "",
  messages: [],
  suggestionsHidden: false,
};
const listeners = new Set<() => void>();

let snapshot: ChatSnapshotData = EMPTY_SNAPSHOT;
let initialized = false;

export function createChatId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isMessage(value: unknown): value is ChatMessageData {
  if (!value || typeof value !== "object") return false;

  const message = value as Partial<ChatMessageData>;

  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string"
  );
}

function parseSnapshot(raw: string | null): ChatSnapshotData | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<ChatSnapshotData>;

    if (typeof parsed.sessionId !== "string" || !Array.isArray(parsed.messages)) {
      return null;
    }

    const messages = parsed.messages.filter(isMessage).slice(-20);

    if (messages.length === 0) return null;

    return {
      sessionId: parsed.sessionId,
      messages,
      suggestionsHidden: parsed.suggestionsHidden === true,
    };
  } catch {
    return null;
  }
}

function commit(next: ChatSnapshotData, persist = true) {
  snapshot = next;

  if (persist && typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      return;
    }
  }

  for (const listener of listeners) listener();
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY) return;

  const next = parseSnapshot(event.newValue);

  if (next) commit(next, false);
}

export function subscribeChat(listener: () => void) {
  listeners.add(listener);

  if (!initialized && typeof window !== "undefined") {
    initialized = true;
    window.addEventListener("storage", handleStorage);

    let restored: ChatSnapshotData | null = null;

    try {
      restored = parseSnapshot(window.sessionStorage.getItem(STORAGE_KEY));
    } catch {
      restored = null;
    }

    commit(
      restored ?? {
        sessionId: createChatId(),
        messages: [GREETING_MESSAGE],
        suggestionsHidden: false,
      }
    );
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function getChatSnapshot() {
  return snapshot;
}

export function getChatServerSnapshot() {
  return EMPTY_SNAPSHOT;
}

export function appendChatMessages(messages: ChatMessageData[]) {
  commit({
    sessionId: snapshot.sessionId,
    messages: [...snapshot.messages, ...messages].slice(-20),
    suggestionsHidden: snapshot.suggestionsHidden,
  });
}

export function updateChatMessage(id: string, content: string) {
  commit({
    sessionId: snapshot.sessionId,
    messages: snapshot.messages.map((message) =>
      message.id === id ? { ...message, content } : message
    ),
    suggestionsHidden: snapshot.suggestionsHidden,
  });
}

export function hideChatSuggestions() {
  commit({ ...snapshot, suggestionsHidden: true });
}

export function resetChat() {
  commit({
    sessionId: createChatId(),
    messages: [{ ...GREETING_MESSAGE }],
    suggestionsHidden: snapshot.suggestionsHidden,
  });
}
