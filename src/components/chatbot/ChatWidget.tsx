"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Bot, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import {
  appendChatMessages,
  createChatId,
  getChatServerSnapshot,
  getChatSnapshot,
  GREETING_MESSAGE,
  hideChatSuggestions,
  resetChat,
  subscribeChat,
  updateChatMessage,
  type ChatMessageData,
} from "@/lib/chatbot/chat-store";
import { cn } from "@/lib/utils";
import { ChatMessage } from "./ChatMessage";

const FALLBACK_MESSAGES = [GREETING_MESSAGE];

const suggestions = [
  "Que fait NETERO ?",
  "Quels boilerplates sont gratuits ?",
  "Comment créer un compte ?",
  "Comment fonctionne le générateur IA ?",
  "Quelles sont les offres ?",
];

export function ChatWidget() {
  const chat = useSyncExternalStore(
    subscribeChat,
    getChatSnapshot,
    getChatServerSnapshot
  );
  const messages = chat.messages.length > 0 ? chat.messages : FALLBACK_MESSAGES;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const contentRef = useRef("");

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function resetConversation() {
    abortRef.current?.abort();
    abortRef.current = null;
    contentRef.current = "";
    setInput("");
    setLoading(false);
    resetChat();
  }

  async function sendMessage(value: string) {
    const question = value.trim();

    if (!question || loading || !chat.sessionId) return;

    const userMessage: ChatMessageData = {
      id: createChatId(),
      role: "user",
      content: question,
    };
    const assistantMessage: ChatMessageData = {
      id: createChatId(),
      role: "assistant",
      content: "",
    };
    const nextMessages = [...messages, userMessage];

    appendChatMessages([userMessage, assistantMessage]);
    setInput("");
    setLoading(true);
    contentRef.current = "";

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: chat.sessionId,
          messages: nextMessages.slice(-20).map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Assistant indisponible.");
      }

      if (!response.body) {
        throw new Error("Assistant indisponible.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;

        contentRef.current += decoder.decode(chunk, { stream: true });
        updateChatMessage(assistantMessage.id, contentRef.current);
      }

      contentRef.current += decoder.decode();

      const finalContent = contentRef.current.trim()
        ? contentRef.current
        : "Je n'ai pas pu générer de réponse. Réessayez.";

      updateChatMessage(assistantMessage.id, finalContent);
    } catch (error) {
      const message =
        error instanceof Error && error.name !== "AbortError"
          ? error.message
          : "Une erreur est survenue. Réessayez.";

      updateChatMessage(assistantMessage.id, message);
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <>
      {open && (
        <section
          id="netero-chat-panel"
          role="dialog"
          aria-label="Assistant NETERO"
          className="fixed bottom-[calc(8.5rem_+_env(safe-area-inset-bottom))] left-3 right-3 z-50 mx-auto flex h-[min(28rem,calc(100dvh-10rem))] w-auto max-w-sm flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-2xl sm:bottom-40 sm:left-auto sm:right-6 sm:mx-0 sm:h-[min(32rem,calc(100dvh-13rem))] sm:w-[24rem]"
        >
          <header className="flex items-center justify-between gap-2 border-b border-outline-variant/40 bg-surface-container px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary sm:h-9 sm:w-9">
                <Bot size={18} />
              </span>
              <div>
                <h2 className="font-label-md text-[13px] font-semibold text-on-surface sm:text-label-md">
                  Assistant NETERO
                </h2>
                <p className="font-body-sm text-[10px] text-on-surface-variant sm:text-[11px]">
                  Questions sur NETERO uniquement
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetConversation}
                aria-label="Nouvelle discussion"
                title="Nouvelle discussion"
                className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface sm:h-8 sm:w-8"
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer le chat"
                className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface sm:h-8 sm:w-8"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div
            ref={scrollRef}
            aria-live="polite"
            className="flex-1 space-y-2 overflow-y-auto px-3 py-2.5 sm:px-4 sm:py-4"
          >
            {messages.map((message) => (
              <ChatMessage key={message.id} role={message.role} content={message.content} />
            ))}
          </div>

          {!chat.suggestionsHidden && (
            <div className="border-t border-outline-variant/40 px-3 py-2 sm:px-4 sm:py-3">
              <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2">
                <p className="font-label-sm text-label-sm font-semibold text-on-surface-variant">
                  Suggestions
                </p>
                <button
                  type="button"
                  onClick={hideChatSuggestions}
                  aria-label="Masquer les suggestions"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendMessage(suggestion)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-outline-variant/40 bg-surface-container px-2.5 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-outline-variant/40 p-2.5 sm:p-3"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Posez votre question…"
              aria-label="Votre question"
              className="min-w-0 flex-1 rounded-full border border-outline-variant/40 bg-surface-container px-3 py-2 font-body-sm text-body-sm text-on-surface outline-none placeholder:text-on-surface-variant focus:border-primary-container sm:px-4 sm:py-2.5"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Envoyer le message"
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary transition-opacity sm:h-10 sm:w-10",
                loading || !input.trim() ? "cursor-not-allowed opacity-50" : "hover:opacity-90"
              )}
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="netero-chat-panel"
        aria-label={open ? "Fermer l'assistant NETERO" : "Ouvrir l'assistant NETERO"}
        className="fixed bottom-[calc(5rem_+_env(safe-area-inset-bottom))] right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-xl transition-transform hover:bg-primary-fixed-dim active:scale-95 sm:bottom-24 sm:right-6 sm:h-14 sm:w-14"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </>
  );
}
