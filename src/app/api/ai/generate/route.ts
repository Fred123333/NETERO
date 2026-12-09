import { NextResponse, type NextRequest } from "next/server";
import { buildSpecWithAI, canUseGenerator, generateProjectFiles, getAuthedContext, normalizeSpec, GENERATION_COST } from "@/lib/ai/builder";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx?.user || !ctx.profile) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const prompt = String(b.prompt ?? "").trim();
  const mode = b.mode === "beginner" ? "beginner" : "developer";
  const projectId = typeof b.projectId === "string" && b.projectId ? b.projectId : null;
  const projectName = typeof b.projectName === "string" ? b.projectName.slice(0, 80) : null;
  const rawSpec = b.spec;

  if (prompt.length < 10) return NextResponse.json({ error: "Décrivez votre besoin (au moins 10 caractères)." }, { status: 400 });
  if (prompt.length > 6000) return NextResponse.json({ error: "Description trop longue." }, { status: 400 });

  const allowed = canUseGenerator(ctx.profile);
  if (!allowed.ok) return NextResponse.json({ error: allowed.reason }, { status: 402 });

  const spec = rawSpec ? normalizeSpec(rawSpec, prompt, mode) : (await buildSpecWithAI(prompt, mode)).spec;
  const files = generateProjectFiles(spec);
  const model = process.env.OPENAI_CHAT_MODEL?.trim() || "netero-builder-v1";

  // Crée le run (en cours) pour avoir un run_id traçable avant débit.
  const { data: run, error: runError } = await ctx.supabase
    .from("generation_runs")
    .insert({
      user_id: ctx.user.id,
      project_id: projectId,
      prompt,
      status: "en_cours",
      model,
      duration_seconds: 0,
      credits: GENERATION_COST,
      files: 0,
      mode,
      spec,
      stack: [spec.stack.framework, spec.stack.database, spec.stack.auth, spec.stack.styling],
      result_files: [],
      project_name: projectName || spec.name,
    })
    .select("id")
    .single();

  if (runError || !run) {
    return NextResponse.json({ error: `Génération impossible : ${runError?.message ?? "erreur"}` }, { status: 500 });
  }

  // Débit atomique côté serveur (la colonne credits est protégée par trigger).
  const { data: remaining, error: debitError } = await ctx.supabase.rpc("debit_generation_credits", { p_cost: GENERATION_COST });
  if (debitError) {
    await ctx.supabase.from("generation_runs").update({ status: "échoué", error: "Crédits insuffisants" }).eq("id", run.id);
    const msg = debitError.message.includes("insufficient_credits")
      ? "Crédits insuffisants."
      : `Impossible de débiter les crédits : ${debitError.message}`;
    return NextResponse.json({ error: msg }, { status: 402 });
  }

  const { error: completeError } = await ctx.supabase
    .from("generation_runs")
    .update({
      status: "terminé",
      duration_seconds: 1,
      files: files.length,
      result_files: files,
      project_name: projectName || spec.name,
      error: null,
    })
    .eq("id", run.id);

  if (completeError) {
    // remboursement best-effort (backend/service_role), non duplicable
    const admin = createAdminClient();
    if (admin) {
      await admin.rpc("refund_generation_credits", { p_user_id: ctx.user.id, p_run_id: run.id });
    }
    await ctx.supabase.from("generation_runs").update({ status: "échoué", error: completeError.message }).eq("id", run.id);
    return NextResponse.json({ error: `Génération impossible : ${completeError.message}` }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    runId: run.id,
    spec,
    files: files.map((f) => ({ path: f.path, size: f.content.length })),
    creditsDebited: GENERATION_COST,
    creditsRemaining: typeof remaining === "number" ? remaining : Math.max(0, (ctx.profile.credits ?? 0) - GENERATION_COST),
  });
}
