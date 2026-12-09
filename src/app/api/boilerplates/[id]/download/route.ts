import { NextResponse, type NextRequest } from "next/server";
import { boilerplateDetails } from "@/lib/data/boilerplate-details";

const GITHUB_BASE = "https://github.com/Fred123333/Templates/raw/main/templates";

function safeFilename(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "template";
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const detail = boilerplateDetails[id];
  const archiveName = detail?.archiveName ?? id;
  const downloadUrl =
    detail?.downloadUrl && /\.zip$/i.test(new URL(detail.downloadUrl).pathname)
      ? detail.downloadUrl
      : `${GITHUB_BASE}/${encodeURIComponent(archiveName)}.zip`;

  const upstream = await fetch(downloadUrl, {
    cache: "no-store",
    redirect: "follow",
  });

  if (!upstream.ok || !upstream.body) {
    if (detail?.repoUrl) {
      return NextResponse.redirect(detail.repoUrl);
    }
    return NextResponse.json(
      { error: `Téléchargement impossible (HTTP ${upstream.status})` },
      { status: 502 },
    );
  }

  const filename = `${safeFilename(archiveName)}.zip`;
  const length = upstream.headers.get("content-length");

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      ...(length ? { "Content-Length": length } : {}),
    },
  });
}
