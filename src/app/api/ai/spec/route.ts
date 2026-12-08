import { NextResponse, type NextRequest } from "next/server";
import { buildSpecWithAI, getAuthedContext, normalizeSpec } from "@/lib/ai/builder";

export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx?.user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const prompt = String(b.prompt ?? "").trim();
  const mode = b.mode === "beginner" ? "beginner" : "developer";
  if (prompt.length < 10) return NextResponse.json({ error: "Décrivez votre besoin (au moins 10 caractères)." }, { status: 400 });
  if (prompt.length > 6000) return NextResponse.json({ error: "Description trop longue." }, { status: 400 });

  const { spec, model, usedAi } = await buildSpecWithAI(prompt, mode);
  return NextResponse.json({ spec: normalizeSpec(spec, prompt, mode), model, usedAi });
}
