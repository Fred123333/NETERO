import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { boilerplateSpecSchema } from "@/lib/agent/boilerplate/schema";
import {
  createBoilerplateJob,
  runBoilerplateJob,
  type BoilerplateProgressEvent,
} from "@/lib/agent/boilerplate/run";

export const maxDuration = 300;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Accès réservé aux administrateurs." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const parsed = boilerplateSpecSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Spécification invalide." },
      { status: 400 }
    );
  }

  let jobId: string;
  try {
    jobId = await createBoilerplateJob(parsed.data, user.id, { supabase });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Impossible de créer le job." },
      { status: 500 }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: BoilerplateProgressEvent | { type: "error"; message: string }) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        send({ type: "job", jobId });
        await runBoilerplateJob(jobId, { supabase, onEvent: send, billable: profile?.role !== "admin" });
      } catch (err) {
        send({ type: "error", message: err instanceof Error ? err.message : "Génération échouée." });
      } finally {
        if (!closed) {
          try {
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          } catch {
            void 0;
          }
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
