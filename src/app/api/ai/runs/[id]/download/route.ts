import { NextResponse, type NextRequest } from "next/server";
import { getAuthedContext, safeFileList } from "@/lib/ai/builder";
import { createZip } from "@/lib/zip";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthedContext();
  if (!ctx?.user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await params;

  const { data, error } = await ctx.supabase
    .from("generation_runs")
    .select("id,user_id,project_name,prompt,result_files")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });
  if (data.user_id !== ctx.user.id) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  const files = safeFileList((data as any).result_files);
  if (!files.length) return NextResponse.json({ error: "Aucun fichier à télécharger." }, { status: 404 });

  const zip = createZip(files);
  const name = String((data as any).project_name || "netero-app").replace(/[^a-zA-Z0-9._-]+/g, "-");
  return new NextResponse(new Uint8Array(zip), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
