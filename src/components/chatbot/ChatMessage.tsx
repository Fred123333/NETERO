import { cn } from "@/lib/utils";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
}

export function ChatMessage({ role, content }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 font-body-sm text-[11px] leading-relaxed shadow-sm",
          isUser
            ? "bg-primary-container text-on-primary"
            : "bg-surface-container-high text-on-surface"
        )}
      >
        {content || (
          <span className="inline-flex items-center gap-1" aria-label="Réponse en cours">
            <span className="h-1 w-1 animate-pulse rounded-full bg-on-surface-variant" />
            <span className="h-1 w-1 animate-pulse rounded-full bg-on-surface-variant [animation-delay:150ms]" />
            <span className="h-1 w-1 animate-pulse rounded-full bg-on-surface-variant [animation-delay:300ms]" />
          </span>
        )}
      </div>
    </div>
  );
}
