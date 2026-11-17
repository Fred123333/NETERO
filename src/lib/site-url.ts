import type { NextRequest } from "next/server";

export function getSiteUrl(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const origin = configured
    ? configured.replace(/\/+$/, "")
    : request.nextUrl.origin;

  return origin;
}
