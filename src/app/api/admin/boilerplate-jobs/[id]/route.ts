import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function ensureAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) as NextResponse | undefined };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) as NextResponse | undefined };
  return { supabase, user };
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await ensureAdmin();
  if (ctx.error) return ctx.error;
  const { id } = await params;

  const { data: job, error } = await ctx.supabase!
    .from("boilerplate_jobs")
    .select("id, artifact_path")
    .eq("id", id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!job) return NextResponse.json({ error: "Job introuvable." }, { status: 404 });

  // Nettoie l'artefact ZIP si présent (storage) puis supprime le job (cascade sur job_files).
  if (job.artifact_path) {
    const admin = createAdminClient() ?? ctx.supabase!;
    await admin.storage.from("boilerplates").remove([job.artifact_path]);
  }

  const { error: delError } = await ctx.supabase!.from("boilerplate_jobs").delete().eq("id", id);
  if (delError) return NextResponse.json({ error: delError.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
