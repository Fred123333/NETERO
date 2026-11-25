import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { NextResponse, type NextRequest } from "next/server";
import { consumeChatQuota } from "@/lib/chatbot/rate-limit";
import { chatSystemPrompt } from "@/lib/chatbot/prompt";
import { chatRequestSchema } from "@/lib/chatbot/validation";

export const maxDuration = 30;

const MAX_BODY_BYTES = 32_000;

function getQuotaKey(request: NextRequest, sessionId: string) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "local";
  return `${ip}:${sessionId}`;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");

  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Requête trop volumineuse." }, { status: 413 });
  }

  const rawBody = await request.text();

  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Requête trop volumineuse." }, { status: 413 });
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = chatRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const quota = consumeChatQuota(getQuotaKey(request, parsed.data.sessionId));

  if (!quota.allowed) {
    return NextResponse.json(
      { error: "Trop de messages envoyés. Réessayez dans quelques instants." },
      {
        status: 429,
        headers: { "Retry-After": String(quota.retryAfter) },
      }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: "Assistant indisponible : configuration IA manquante." },
      { status: 503 }
    );
  }

  const provider = createOpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    headers: {
      "HTTP-Referer": new URL(request.url).origin,
      "X-OpenRouter-Title": "Netero",
    },
  });
  const modelId = process.env.OPENAI_CHAT_MODEL?.trim() || "openai/gpt-4o-mini";
  type ChatModelId = Parameters<typeof provider.chat>[0];

  try {
    const result = streamText({
      model: provider.chat(modelId as ChatModelId),
      system: chatSystemPrompt,
      messages: parsed.data.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      temperature: 0.3,
      maxOutputTokens: 500,
      abortSignal: request.signal,
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const part of result.fullStream) {
            if (part.type === "text-delta") {
              controller.enqueue(encoder.encode(part.text));
            } else if (part.type === "error") {
              controller.enqueue(
                encoder.encode("Assistant temporairement indisponible.")
              );
              break;
            }
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-RateLimit-Remaining": String(quota.remaining),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Assistant temporairement indisponible." },
      { status: 502 }
    );
  }
}
