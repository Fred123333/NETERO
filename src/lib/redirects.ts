export const OAUTH_NEXT_COOKIE = "netero_oauth_next";

export function getSafeRedirect(search: string, fallback = "/dashboard") {
  const target = new URLSearchParams(search).get("redirect");

  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return fallback;
  }

  return target;
}
