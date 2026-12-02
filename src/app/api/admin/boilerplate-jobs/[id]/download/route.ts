import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const profile = await requireAdmin();
  if (!profile) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.from("boilerplate_jobs").select("artifact_path").eq("id", id).single();
  if (error || !data?.artifact_path) return NextResponse.json({ error: "Artifact not found" }, { status: 404 });

  const { data: signed, error: signError } = await supabase.storage
    .from("boilerplates")
    .createSignedUrl(data.artifact_path, 60);
  if (signError || !signed?.signedUrl) return NextResponse.json({ error: "Cannot sign URL" }, { status: 500 });

  return NextResponse.redirect(signed.signedUrl);
}