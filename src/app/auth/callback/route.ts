import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { OAUTH_NEXT_COOKIE } from "@/lib/redirects";
import { getSiteUrl } from "@/lib/site-url";

function isRecoverySession(accessToken: string | null | undefined): boolean {
  if (!accessToken) return false;

  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return false;

    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { amr?: Array<string | { method?: string }> };

    if (!Array.isArray(claims.amr)) return false;

    return claims.amr.some((entry) =>
      typeof entry === "string" ? entry === "recovery" : entry.method === "recovery"
    );
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const siteUrl = getSiteUrl(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next =
    searchParams.get("next") ??
    request.cookies.get(OAUTH_NEXT_COOKIE)?.value ??
    "/dashboard";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  const requestedRecovery =
    type === "recovery" || safeNext.startsWith("/reinitialisation");

  const failure = () => {
    const url = requestedRecovery
      ? `${siteUrl}/mot-de-passe-oublie?error=lien-expire`
      : `${siteUrl}/connexion?error=oauth`;
    const redirect = NextResponse.redirect(url);
    redirect.cookies.delete(OAUTH_NEXT_COOKIE);
    return redirect;
  };

  if (searchParams.get("error")) {
    console.error(
      "[auth/callback] Supabase error:",
      searchParams.get("error_code"),
      searchParams.get("error_description")
    );
    return failure();
  }

  const response = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set({ name, value, ...options });
          });
        },
      },
    }
  );

  let accessToken: string | null = null;

  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) {
      console.error("[auth/callback] verifyOtp failed:", error.message);
      return failure();
    }
    accessToken = data.session?.access_token ?? null;
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
      return failure();
    }
    accessToken = data.session?.access_token ?? null;
  } else {
    console.error("[auth/callback] missing code/token_hash in callback URL");
    return failure();
  }

  const isRecovery = requestedRecovery || isRecoverySession(accessToken);
  const destination = isRecovery ? "/reinitialisation" : safeNext;

  const redirect = NextResponse.redirect(`${siteUrl}${destination}`);
  response.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie);
  });
  redirect.cookies.delete(OAUTH_NEXT_COOKIE);
  return redirect;
}
