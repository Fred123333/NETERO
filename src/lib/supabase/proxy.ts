import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const protectedPrefixes = ["/dashboard", "/admin"];
const authPages = ["/connexion", "/inscription"];

function redirectWithSession(url: URL, sessionResponse: NextResponse) {
  const redirect = NextResponse.redirect(url);

  sessionResponse.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie);
  });

  ["cache-control", "expires", "pragma"].forEach((header) => {
    const value = sessionResponse.headers.get(header);
    if (value) redirect.headers.set(header, value);
  });

  return redirect;
}

export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname === "/" &&
    (request.nextUrl.searchParams.has("code") ||
      request.nextUrl.searchParams.has("token_hash"))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
        },
      },
    }
  );

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = authPages.includes(pathname);

  if (isProtected && !claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = `?redirect=${encodeURIComponent(`${pathname}${search}`)}`;
    return redirectWithSession(url, response);
  }

  const needsRole = (isAuthPage || pathname.startsWith("/admin")) && Boolean(claims?.sub);

  let isAdmin = false;
  if (needsRole) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", claims!.sub)
      .maybeSingle();
    isAdmin = profile?.role === "admin";
  }

  if (isAuthPage && claims) {
    const url = request.nextUrl.clone();
    url.pathname = isAdmin ? "/admin" : "/dashboard";
    url.search = "?welcome=1";
    return redirectWithSession(url, response);
  }

  if (pathname.startsWith("/admin") && claims?.sub && !isAdmin) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "?denied=admin";
    return redirectWithSession(url, response);
  }

  return response;
}
