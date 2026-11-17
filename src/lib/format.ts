export function getInitials(name: string | null | undefined, email?: string | null) {
  const source = name?.trim() || email?.trim() || "NET";
  const parts = source.split(/[\s._@-]+/).filter(Boolean);
  if (parts.length === 0) return "NET";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function displayName(profile: { full_name?: string | null; username?: string | null } | null, email?: string | null) {
  return profile?.full_name?.trim() || profile?.username?.trim() || email?.split("@")[0] || "Utilisateur";
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function planLabel(plan: string | null | undefined) {
  if (plan === "pro") return "Pro All-Access";
  if (plan === "lifetime") return "Lifetime";
  return "Gratuit";
}

export function cliId(userId: string) {
  return `usr_${userId.replace(/-/g, "").slice(0, 12)}`;
}
