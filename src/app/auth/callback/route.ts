import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { OAUTH_NEXT_COOKIE } from "@/lib/redirects";
import { getSiteUrl } from "@/lib/site-url";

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

  const oauthError = () => NextResponse.redirect(`${siteUrl}/connexion?error=oauth`);

  if (searchParams.get("error")) {
    const redirect = oauthError();
    redirect.cookies.delete(OAUTH_NEXT_COOKIE);
    return redirect;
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

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      const redirect = oauthError();
      redirect.cookies.delete(OAUTH_NEXT_COOKIE);
      return redirect;
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const redirect = oauthError();
      redirect.cookies.delete(OAUTH_NEXT_COOKIE);
      return redirect;
    }
  } else {
    const redirect = oauthError();
    redirect.cookies.delete(OAUTH_NEXT_COOKIE);
    return redirect;
  }

  const redirect = NextResponse.redirect(`${siteUrl}${safeNext}`);
  response.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie);
  });
  redirect.cookies.delete(OAUTH_NEXT_COOKIE);
  return redirect;
}
