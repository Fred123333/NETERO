import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profiles } from "@/lib/auth";
import { displayName, formatDate, formatDateTime, planLabel } from "@/lib/format";
import type {
  AdminBoilerplate,
  AdminKpi,
  AdminNotification,
  AdminProject,
  AiConsumer,
  AiModel,
  EvolutionPoint,
  LicenseInspection,
  LicenseRow,
  LiveEvent,
  MixPoint,
  MrrPoint,
  PaymentRow,
  ProjectionPoint,
  RecentSubscription,
  RevenuePoint,
  SignupPoint,
} from "@/lib/data/admin";

type Row = Record<string, unknown>;

async function fetchRows<T extends Row = Row>(
  table: string,
  order?: { column: string; ascending?: boolean }
): Promise<T[]> {
  try {
    const supabase = await createClient();
    let query = supabase.from(table).select("*");
    if (order) query = query.order(order.column, { ascending: order.ascending ?? false });
    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as T[];
  } catch {
    return [];
  }
}

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function num(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function arr(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function bool(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function iso(value: unknown): string {
  return str(value) || new Date(0).toISOString();
}

function fcfa(value: number): string {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} â‚¬`;
}

function compact(value: number): string {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value);
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(new Date(year, month - 1, 1));
}

function dayLabel(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit" }).format(
    new Date(year, month - 1, day)
  );
}

function shiftDate(date: Date, amount: number, unit: "day" | "month"): Date {
  const next = new Date(date);
  if (unit === "day") next.setDate(next.getDate() + amount);
  else next.setMonth(next.getMonth() + amount);
  return next;
}

function bucketSeries<T>(
  count: number,
  step: "day" | "month",
  build: (key: string, date: Date) => T
): T[] {
  const today = new Date();
  const result: T[] = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = shiftDate(today, -index, step);
    const key = step === "day" ? dayKey(date) : monthKey(date);
    result.push(build(key, date));
  }
  return result;
}

// ============================================================
// Lecture des tables rÃ©elles
// ============================================================
export const getProfiles = cache(() => fetchRows<Row>("profiles", { column: "created_at" }));
export const getProjects = cache(() => fetchRows<Row>("projects", { column: "updated_at" }));
export const getSubscriptions = cache(() => fetchRows<Row>("subscriptions", { column: "created_at" }));
export const getPayments = cache(() => fetchRows<Row>("payments", { column: "created_at" }));
export const getRuns = cache(() => fetchRows<Row>("generation_runs", { column: "created_at" }));
export const getNotifications = cache(() =>
  fetchRows<Row>("platform_notifications", { column: "created_at" })
);
export const getApiKeys = cache(() => fetchRows<Row>("api_keys", { column: "created_at" }));
export const getBoilerplates = cache(() => fetchRows<Row>("boilerplates", { column: "updated_at" }));
export const getAiModels = cache(() => fetchRows<Row>("ai_models"));

// ============================================================
// ParamÃ¨tres (rÃ©els, persistÃ©s)
// ============================================================
export interface AdminSettings {
  platformName: string;
  supportEmail: string;
  platformUrl: string;
  timezone: string;
  maintenance: boolean;
  require2fa: boolean;
  ssoEnforced: boolean;
  ipAllowlist: string;
  sessionTimeout: string;
  alerts: {
    security: boolean;
    payments: boolean;
    ai: boolean;
    weekly: boolean;
    marketing: boolean;
  };
}

export const defaultAdminSettings: AdminSettings = {
  platformName: "NETERO",
  supportEmail: "",
  platformUrl: "",
  timezone: "Europe/Paris (CET)",
  maintenance: false,
  require2fa: false,
  ssoEnforced: false,
  ipAllowlist: "",
  sessionTimeout: "8 heures",
  alerts: { security: true, payments: true, ai: true, weekly: false, marketing: false },
};

export const getAdminSettings = cache(async (profile: Profiles | null): Promise<AdminSettings> => {
  const rows = await fetchRows<Row>("platform_settings");
  const stored = rows.find((row) => str(row.key) === "general")?.value;
  const value = stored && typeof stored === "object" ? (stored as Partial<AdminSettings>) : {};
  return {
    ...defaultAdminSettings,
    ...value,
    supportEmail: str(value.supportEmail, profile?.email ?? ""),
    alerts: { ...defaultAdminSettings.alerts, ...(value.alerts ?? {}) },
  };
});

export interface AdminApiKeyInfo {
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export const getAdminApiKey = cache(async (userId: string): Promise<AdminApiKeyInfo | null> => {
  const keys = await getApiKeys();
  const key = keys.find((row) => str(row.user_id) === userId && !str(row.revoked_at));
  if (!key) return null;
  return {
    prefix: str(key.key_prefix),
    createdAt: iso(key.created_at),
    lastUsedAt: str(key.last_used_at) || null,
  };
});

// ============================================================
// Vue d'ensemble
// ============================================================
export const getOverviewData = cache(async () => {
  const [profiles, projects, subscriptions, payments, runs, boilerplates] = await Promise.all([
    getProfiles(),
    getProjects(),
    getSubscriptions(),
    getPayments(),
    getRuns(),
    getBoilerplates(),
  ]);

  const activeUsers = profiles.filter((row) => str(row.status) === "active").length;
  const revenue = payments
    .filter((row) => str(row.status) === "Réussi")
    .reduce((sum, row) => sum + num(row.amount), 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const revenueThisMonth = payments
    .filter((row) => str(row.status) === "Réussi" && new Date(iso(row.created_at)) >= monthStart)
    .reduce((sum, row) => sum + num(row.amount), 0);

  const kpis: AdminKpi[] = [
    { label: "Utilisateurs totaux", value: compact(profiles.length), hint: "Comptes enregistrÃ©s", icon: "users" },
    { label: "Utilisateurs actifs", value: compact(activeUsers), hint: `${profiles.length ? Math.round((activeUsers / profiles.length) * 100) : 0} % des comptes`, trend: "up", icon: "activity" },
    { label: "Projets crÃ©Ã©s", value: compact(projects.length), hint: "Tous les workspaces", icon: "layers" },
    { label: "Générations IA", value: compact(runs.length), hint: `${runs.filter((row) => str(row.status) === "terminÃ©").length} terminÃ©es`, icon: "sparkles" },
    { label: "Revenus du mois", value: fcfa(revenueThisMonth), hint: `${compact(revenue)} â‚¬ cumulÃ©s`, trend: "up", icon: "euro" },
    { label: "Boilerplates", value: compact(boilerplates.length), hint: `${boilerplates.filter((row) => str(row.status) === "Publié").length} publiÃ©s`, icon: "layers" },
  ];

  const signupSeries: Record<"30j" | "90j" | "12m", SignupPoint[]> = {
    "30j": [],
    "90j": [],
    "12m": [],
  };
  signupSeries["30j"] = bucketSeries(30, "day", (key) => ({
    label: dayLabel(key),
    inscriptions: profiles.filter((row) => dayKey(new Date(iso(row.created_at))) === key).length,
    actifs: profiles.filter((row) => row.last_login_at && dayKey(new Date(iso(row.last_login_at))) === key).length,
  }));
  signupSeries["90j"] = bucketSeries(12, "day", (key, date) => {
    const from = shiftDate(date, -6, "day");
    return {
      label: dayLabel(key),
      inscriptions: profiles.filter((row) => {
        const created = new Date(iso(row.created_at));
        return created >= from && created <= date;
      }).length,
      actifs: profiles.filter((row) => {
        if (!row.last_login_at) return false;
        const login = new Date(iso(row.last_login_at));
        return login >= from && login <= date;
      }).length,
    };
  });
  signupSeries["12m"] = bucketSeries(12, "month", (key) => ({
    label: monthLabel(key),
    inscriptions: profiles.filter((row) => monthKey(new Date(iso(row.created_at))) === key).length,
    actifs: profiles.filter((row) => {
      if (!row.last_login_at) return false;
      const login = new Date(iso(row.last_login_at));
      return monthKey(login) === key;
    }).length,
  }));

  const buildMrr = (count: number): MrrPoint[] =>
    bucketSeries(count, "month", (key) => ({
      label: monthLabel(key),
      mrr: payments
        .filter((row) => str(row.status) === "Réussi" && monthKey(new Date(iso(row.created_at))) === key)
        .reduce((sum, row) => sum + num(row.amount), 0),
    }));
  const mrrSeries = { "6m": buildMrr(6), "12m": buildMrr(12), "24m": buildMrr(24) };

  const liveEvents: LiveEvent[] = [
    ...profiles.slice(-5).map((row, index) => ({
      id: `user-${str(row.id)}-${index}`,
      title: `Nouveau compte : ${displayName({ full_name: str(row.full_name), username: str(row.username) }, str(row.email))}`,
      detail: str(row.email),
      time: formatDate(iso(row.created_at)),
      kind: "user" as const,
      date: iso(row.created_at),
    })),
    ...payments.slice(-5).map((row, index) => ({
      id: `payment-${str(row.id)}-${index}`,
      title: `Paiement de ${fcfa(num(row.amount))}`,
      detail: `${str(row.client)} â€¢ ${str(row.product)}`,
      time: formatDate(iso(row.created_at)),
      kind: "payment" as const,
      date: iso(row.created_at),
    })),
    ...runs.slice(-5).map((row, index) => ({
      id: `run-${str(row.id)}-${index}`,
      title: `Génération ${str(row.status)}`,
      detail: `${str(row.model)} â€¢ ${num(row.credits)} crÃ©dits`,
      time: formatDate(iso(row.created_at)),
      kind: "generation" as const,
      date: iso(row.created_at),
    })),
    ...subscriptions.slice(-5).map((row, index) => ({
      id: `sub-${str(row.id)}-${index}`,
      title: `Licence ${str(row.plan)}`,
      detail: str(row.client),
      time: formatDate(iso(row.created_at)),
      kind: "subscription" as const,
      date: iso(row.created_at),
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      title: item.title,
      detail: item.detail,
      time: item.time,
      kind: item.kind,
    }));

  const recentSubscriptions: RecentSubscription[] = subscriptions.slice(0, 6).map((row) => ({
    client: str(row.client),
    email: str(row.email),
    plan: str(row.plan),
    amount: fcfa(num(row.amount)),
    date: formatDate(iso(row.start_date ?? row.created_at)),
    status: str(row.status) === "Actif" ? "Actif" : "En attente",
  }));

  const healthCards = [
    { title: "Comptes", detail: `${compact(profiles.length)} profils synchronisÃ©s`, stat: "OK", icon: "shield" },
    { title: "Projets", detail: `${compact(projects.length)} workspaces dans la base`, stat: "OK", icon: "github" },
    { title: "Stockage", detail: `${compact(runs.length)} exÃ©cutions IA enregistrÃ©es`, stat: "OK", icon: "cpu" },
  ];

  return { kpis, signupSeries, mrrSeries, liveEvents, recentSubscriptions, healthCards };
});

// ============================================================
// Abonnements & licences
// ============================================================
export const getSubscriptionsData = cache(async () => {
  const [subscriptions, profiles] = await Promise.all([getSubscriptions(), getProfiles()]);
  const active = subscriptions.filter((row) => str(row.status) === "Actif").length;
  const revenue = subscriptions.reduce((sum, row) => sum + num(row.amount), 0);
  const rows: LicenseRow[] = subscriptions.map((row) => ({
    id: str(row.id),
    client: str(row.client),
    email: str(row.email),
    plan: str(row.plan),
    seats: str(row.seats, "1 siÃ¨ge"),
    license: str(row.license),
    start: formatDate(iso(row.start_date ?? row.created_at)),
    end: row.end_date ? formatDate(iso(row.end_date)) : "IllimitÃ©",
    amount: fcfa(num(row.amount)),
    status: str(row.status) === "Actif" ? "Actif" : str(row.status) === "Annulé" ? "Annulé" : "Expiré",
  }));
  const kpis: AdminKpi[] = [
    { label: "Licences actives", value: compact(active), hint: `${subscriptions.length} licences au total`, icon: "key" },
    { label: "Comptes payants", value: compact(profiles.filter((row) => str(row.plan) !== "free").length), hint: "Tous plans confondus", icon: "users" },
    { label: "Revenu des licences", value: fcfa(revenue), hint: "Montant enregistrÃ©", icon: "euro" },
    { label: "Taux d'activation", value: `${subscriptions.length ? Math.round((active / subscriptions.length) * 100) : 0} %`, hint: "Licences actives / total", icon: "activity" },
  ];
  const inspection: LicenseInspection = rows[0]
    ? {
        holder: rows[0].client,
        email: rows[0].email,
        verified: "Titulaire enregistrÃ©",
        stripe: "Paiement enregistrÃ©",
        activationKey: rows[0].license,
        hash: `ID : ${rows[0].id.slice(0, 8)}`,
        machines: rows[0].seats,
        gateway: "Base de donnÃ©es NETERO",
        heartbeat: rows[0].end,
        aiGeneration: rows[0].status === "Actif" ? "Active" : "Suspendue",
        cli: [],
      }
    : {
        holder: "â€”",
        email: "â€”",
        verified: "Aucune licence",
        stripe: "â€”",
        activationKey: "â€”",
        hash: "â€”",
        machines: "â€”",
        gateway: "â€”",
        heartbeat: "â€”",
        aiGeneration: "â€”",
        cli: [],
      };
  return { kpis, rows, inspection };
});

// ============================================================
// Paiements
// ============================================================
export const getPaymentsData = cache(async () => {
  const payments = await getPayments();
  const rows: PaymentRow[] = payments.map((row) => ({
    id: str(row.id).slice(0, 8),
    client: str(row.client),
    email: str(row.email),
    product: str(row.product),
    amount: fcfa(num(row.amount)),
    method: str(row.method, "Carte"),
    date: formatDateTime(iso(row.created_at)),
    status: str(row.status) === "Réussi" ? "Réussi" : str(row.status) === "Litige" ? "Litige" : "Échoué",
  }));
  const total = payments.reduce((sum, row) => sum + num(row.amount), 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const thisMonth = payments
    .filter((row) => new Date(iso(row.created_at)) >= monthStart)
    .reduce((sum, row) => sum + num(row.amount), 0);
  const kpis: AdminKpi[] = [
    { label: "Chiffre d'affaires", value: fcfa(total), hint: "Toutes transactions", icon: "credit-card" },
    { label: "Ce mois-ci", value: fcfa(thisMonth), hint: "Transactions du mois", icon: "activity" },
    { label: "Transactions", value: compact(payments.length), hint: "Nombre total", icon: "users" },
    { label: "Réussites", value: compact(payments.filter((row) => str(row.status) === "Réussi").length), hint: "Paiements confirmÃ©s", icon: "shield" },
  ];
  const buildRevenue = (count: number): RevenuePoint[] =>
    bucketSeries(count, "month", (key) => ({
      label: monthLabel(key),
      mrr: payments
        .filter((row) => monthKey(new Date(iso(row.created_at))) === key)
        .reduce((sum, row) => sum + num(row.amount), 0),
      volume: payments.filter((row) => monthKey(new Date(iso(row.created_at))) === key).length,
    }));
  const revenueSeries = { mois: buildRevenue(12), trimestre: buildRevenue(4), annee: buildRevenue(12), tout: buildRevenue(24) };
  return { kpis, rows, revenueSeries };
});

// ============================================================
// Boilerplates admin
// ============================================================
export const getBoilerplatesData = cache(async () => {
  const boilerplates = await getBoilerplates();
  const rows: AdminBoilerplate[] = boilerplates.map((row) => ({
    id: str(row.id),
    title: str(row.title),
    repo: str(row.repo),
    category: str(row.category),
    stack: arr(row.stack),
    version: str(row.version, "v1.0"),
    tag: str(row.tag),
    price: fcfa(num(row.price)),
    status: str(row.status) === "Publié" ? "Publié" : str(row.status) === "Dépublié" ? "Dépublié" : "Brouillon",
    clones: compact(num(row.clones)),
    thumbnail: str(row.thumbnail),
  }));
  const kpis: AdminKpi[] = [
    { label: "Boilerplates", value: compact(rows.length), hint: "Catalogue enregistrÃ©", icon: "layers" },
    { label: "Publiés", value: compact(rows.filter((row) => row.status === "Publié").length), hint: "Disponibles", icon: "activity" },
    { label: "Clones", value: compact(rows.reduce((sum, row) => sum + num(row.clones.replace(/\D/g, "")), 0)), hint: "Total des clones", icon: "github" },
    { label: "Prix moyen", value: fcfa(rows.length ? rows.reduce((sum, row) => sum + num(row.price.replace(/\D/g, "")), 0) / rows.length : 0), hint: "Sur le catalogue", icon: "credit-card" },
  ];
  const weeklyClones = bucketSeries(7, "day", (key) => ({
    label: dayLabel(key),
    clones: 0,
  }));
  return { kpis, rows, weeklyClones };
});

// ============================================================
// Moteur IA
// ============================================================
export const getAiData = cache(async () => {
  const [rawModels, runs, profiles, projects] = await Promise.all([
    getAiModels(),
    getRuns(),
    getProfiles(),
    getProjects(),
  ]);
  const models: AiModel[] = rawModels.map((row) => ({
    id: str(row.id),
    name: str(row.name),
    engine: str(row.engine),
    runtime: str(row.runtime),
    inputCost: `${num(row.input_cost)} $/M`,
    outputCost: `${num(row.output_cost)} $/M`,
    status: str(row.status) === "En ligne" ? "En ligne" : str(row.status) === "Dégradé" ? "Dégradé" : "Hors ligne",
    uptime: str(row.uptime, "â€”"),
    fallback: str(row.fallback, "â€”"),
    enabled: bool(row.enabled, true),
  }));
  const projectCounts = new Map<string, number>();
  projects.forEach((row) => {
    const key = str(row.user_id);
    projectCounts.set(key, (projectCounts.get(key) ?? 0) + 1);
  });
  const runCounts = new Map<string, number>();
  runs.forEach((row) => {
    const key = str(row.user_id);
    runCounts.set(key, (runCounts.get(key) ?? 0) + 1);
  });
  const consumers: AiConsumer[] = profiles.slice(0, 12).map((row) => {
    const id = str(row.id);
    const count = runCounts.get(id) ?? 0;
    const done = runs.filter((run) => str(run.user_id) === id && str(run.status) === "terminÃ©").length;
    const lastRun = runs.find((run) => str(run.user_id) === id);
    return {
      user: displayName({ full_name: str(row.full_name), username: str(row.username) }, str(row.email)),
      email: str(row.email),
      org: str(row.organization, "â€”"),
      plan: planLabel(str(row.plan)),
      projects: String(projectCounts.get(id) ?? 0),
      credits: compact(num(row.credits)),
      perProject: count ? compact(Math.round(count / (projectCounts.get(id) || 1))) : "0",
      success: count ? `${Math.round((done / count) * 100)} %` : "â€”",
      last: lastRun ? formatDate(iso(lastRun.created_at)) : "â€”",
      pipeline: str(lastRun?.model, "â€”"),
    };
  });
  const kpis: AdminKpi[] = [
    { label: "Générations", value: compact(runs.length), hint: "ExÃ©cutions enregistrÃ©es", icon: "sparkles" },
    { label: "Temps moyen", value: `${runs.length ? (runs.reduce((sum, row) => sum + num(row.duration_seconds), 0) / runs.length).toFixed(1) : "0"} s`, hint: "Par gÃ©nÃ©ration", icon: "activity" },
    { label: "CrÃ©dits consommÃ©s", value: compact(runs.reduce((sum, row) => sum + num(row.credits), 0)), hint: "Total des exÃ©cutions", icon: "euro" },
    { label: "ModÃ¨les actifs", value: compact(models.filter((row) => row.enabled).length), hint: `${models.length} configurÃ©s`, icon: "layers" },
  ];
  const mix: MixPoint[] = Array.from(new Set(runs.map((row) => str(row.model, "netero-engine")))).map((name) => ({
    name,
    jobs: runs.filter((row) => str(row.model, "netero-engine") === name).length,
    clones: 0,
  }));
  return { kpis, models, consumers, mix };
});

// ============================================================
// Projets admin
// ============================================================
export const getAdminProjectsData = cache(async () => {
  const [projects, profiles] = await Promise.all([getProjects(), getProfiles()]);
  const ownerById = new Map(profiles.map((row) => [str(row.id), row]));
  const rows: AdminProject[] = projects.map((row) => {
    const owner = ownerById.get(str(row.user_id));
    const status = str(row.status).toLowerCase();
    return {
      id: str(row.id),
      name: str(row.name),
      user: displayName(
        { full_name: str(owner?.full_name), username: str(owner?.username) },
        str(owner?.email)
      ),
      org: str(owner?.organization, "â€”"),
      stack: arr(row.stack).join(", ") || "â€”",
      status: status.includes("deploy") || status.includes("dÃ©ploy") || status === "publiÃ©" ? "Déployé" : status.includes("Ã©chec") || status.includes("error") || status.includes("failed") ? "Échec" : "Build",
      date: formatDate(iso(row.updated_at)),
      credits: 0,
    };
  });
  const kpis: AdminKpi[] = [
    { label: "Projets", value: compact(rows.length), hint: "Workspaces crÃ©Ã©s", icon: "layers" },
    { label: "Aujourd'hui", value: compact(rows.filter((row) => dayKey(new Date(iso(str(projects.find((p) => str(p.id) === row.id)?.created_at)))) === dayKey(new Date())).length), hint: "CrÃ©Ã©s aujourd'hui", icon: "activity" },
    { label: "Déployés", value: compact(rows.filter((row) => row.status === "Déployé").length), hint: "Projets finalisÃ©s", icon: "shield" },
    { label: "Utilisateurs", value: compact(new Set(projects.map((row) => str(row.user_id))).size), hint: "Ayant au moins un projet", icon: "users" },
  ];
  return { kpis, rows };
});

// ============================================================
// Statistiques
// ============================================================
export const getStatsData = cache(async () => {
  const [profiles, projects, runs, payments] = await Promise.all([
    getProfiles(),
    getProjects(),
    getRuns(),
    getPayments(),
  ]);
  const usersEvolution: EvolutionPoint[] = bucketSeries(12, "month", (key) => ({
    label: monthLabel(key),
    cumules: profiles.filter((row) => {
      const date = new Date(iso(row.created_at));
      return monthKey(date) <= key;
    }).length,
    actifs: profiles.filter((row) => row.last_login_at && monthKey(new Date(iso(row.last_login_at))) === key).length,
  }));
  const plans = [
    { name: "Gratuit", value: profiles.filter((row) => str(row.plan) === "free").length, color: "#8E9192" },
    { name: "Pro", value: profiles.filter((row) => str(row.plan) === "pro").length, color: "#FFFFFF" },
    { name: "Lifetime", value: profiles.filter((row) => str(row.plan) === "lifetime").length, color: "#10B981" },
  ];
  const total = plans.reduce((sum, item) => sum + item.value, 0);
  const formulaDistribution = plans.map((item) => ({
    ...item,
    percent: total ? `${Math.round((item.value / total) * 100)} %` : "0 %",
  }));
  const revenueByMonth = bucketSeries(6, "month", (key) => ({
    label: monthLabel(key),
    total: payments
      .filter((row) => monthKey(new Date(iso(row.created_at))) === key)
      .reduce((sum, row) => sum + num(row.amount), 0),
  }));
  const last = revenueByMonth[revenueByMonth.length - 1]?.total ?? 0;
  const revenueProjection: ProjectionPoint[] = revenueByMonth.map((item, index) => ({
    label: item.label,
    reel: index === revenueByMonth.length - 1 ? item.total : item.total,
    projection: index >= revenueByMonth.length - 2 ? Math.round(last * (1 + (index - revenueByMonth.length + 2) * 0.08)) : undefined,
  }));
  const generatorMix: MixPoint[] = Array.from(new Set(runs.map((row) => str(row.model, "netero-engine")))).map((name) => ({
    name,
    jobs: runs.filter((row) => str(row.model, "netero-engine") === name).length,
    clones: 0,
  }));
  const summary = [
    { label: "ARPU", value: profiles.length ? fcfa(revenueByMonth.reduce((sum, item) => sum + item.total, 0) / 6 / profiles.length) : "0 â‚¬" },
    { label: "Projets / compte", value: profiles.length ? (projects.length / profiles.length).toFixed(1) : "0" },
    { label: "Générations / compte", value: profiles.length ? (runs.length / profiles.length).toFixed(1) : "0" },
  ];
  const kpis: AdminKpi[] = [
    { label: "Inscrits", value: compact(profiles.length), hint: "Comptes totaux", icon: "users" },
    { label: "Croissance", value: total ? `${Math.round((profiles.filter((row) => {
      const date = new Date(iso(row.created_at));
      const start = shiftDate(new Date(), -30, "day");
      return date >= start;
    }).length / total) * 100)} %` : "0 %", hint: "Sur 30 jours", icon: "activity" },
    { label: "Projets", value: compact(projects.length), hint: "Tous utilisateurs", icon: "layers" },
    { label: "Revenu 6 mois", value: fcfa(revenueByMonth.reduce((sum, item) => sum + item.total, 0)), hint: "Transactions rÃ©elles", icon: "euro" },
  ];
  return { kpis, usersEvolution, formulaDistribution, revenueProjection, generatorMix, summary, total };
});

// ============================================================
// Notifications admin
// ============================================================
export const getNotificationsData = cache(async () => {
  const rows: AdminNotification[] = (await getNotifications()).map((row) => ({
    id: str(row.id),
    title: str(row.title),
    detail: str(row.detail),
    time: formatDateTime(iso(row.created_at)),
    tone: str(row.tone, "info") as AdminNotification["tone"],
    read: bool(row.read),
    category: str(row.category, "SystÃ¨me") as AdminNotification["category"],
  }));
  const kpis: AdminKpi[] = [
    { label: "Notifications", value: compact(rows.length), hint: "Journal complet", icon: "activity" },
    { label: "Non lues", value: compact(rows.filter((row) => !row.read).length), hint: "Ã€ traiter", icon: "bell" },
    { label: "Sécurité", value: compact(rows.filter((row) => row.category === "Sécurité").length), hint: "Alertes sÃ©curitÃ©", icon: "shield" },
  ];
  return { kpis, rows };
});

// ============================================================
// Boilerplate Forge
// ============================================================
export interface BoilerplateJob {
  id: string;
  status: string;
  spec: { title?: string; slug?: string; category?: string; description?: string; targetAudience?: string; features?: string[]; stack?: string[] };
  blueprint: { summary?: string; files?: Array<{ path: string; purpose: string }> } | null;
  recipe: string;
  model: string;
  fileCount: number;
  artifactPath: string | null;
  error: string | null;
  logs: string[];
  createdAt: string;
  updatedAt: string;
}

export const getBoilerplateJobs = cache(async (): Promise<BoilerplateJob[]> =>
  (await fetchRows<Row>("boilerplate_jobs", { column: "created_at" })).map((row) => ({
    id: str(row.id),
    status: str(row.status, "queued"),
    spec: (row.spec && typeof row.spec === "object" ? (row.spec as BoilerplateJob["spec"]) : {}),
    blueprint: row.blueprint && typeof row.blueprint === "object" ? (row.blueprint as BoilerplateJob["blueprint"]) : null,
    recipe: str(row.recipe, "saas-starter"),
    model: str(row.model),
    fileCount: num(row.file_count),
    artifactPath: str(row.artifact_path) || null,
    error: str(row.error) || null,
    logs: Array.isArray(row.logs) ? row.logs.map(String).slice(-30) : [],
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  }))
);

// ============================================================
// DonnÃ©es dashboard client
// ============================================================
export interface UserRun {
  id: string;
  prompt: string;
  status: string;
  model: string;
  duration: number;
  credits: number;
  files: number;
  createdAt: string;
}

export const getUserRuns = cache(async (userId: string): Promise<UserRun[]> =>
  (await getRuns())
    .filter((row) => str(row.user_id) === userId)
    .map((row) => ({
      id: str(row.id),
      prompt: str(row.prompt),
      status: str(row.status, "terminÃ©"),
      model: str(row.model, "netero-engine"),
      duration: num(row.duration_seconds),
      credits: num(row.credits),
      files: num(row.files),
      createdAt: iso(row.created_at),
    }))
);

export interface UserInvoice {
  id: string;
  product: string;
  amount: number;
  method: string;
  status: string;
  date: string;
}

export const getUserInvoices = cache(async (userId: string): Promise<UserInvoice[]> =>
  (await getPayments())
    .filter((row) => str(row.user_id) === userId)
    .map((row) => ({
      id: str(row.id).slice(0, 8),
      product: str(row.product),
      amount: num(row.amount),
      method: str(row.method, "Carte"),
      status: str(row.status, "Réussi"),
      date: iso(row.created_at),
    }))
);

export const getUserFavorites = cache(async (userId: string): Promise<string[]> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("favorites")
      .select("boilerplate_id")
      .eq("user_id", userId);
    if (error) return [];
    return (data ?? []).map((row) => str((row as Row).boilerplate_id));
  } catch {
    return [];
  }
});

export interface UserApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revoked: boolean;
}

export const getUserApiKeys = cache(async (userId: string): Promise<UserApiKey[]> =>
  (await getApiKeys())
    .filter((row) => str(row.user_id) === userId)
    .map((row) => ({
      id: str(row.id),
      name: str(row.name, "CLI"),
      prefix: str(row.key_prefix),
      createdAt: iso(row.created_at),
      lastUsedAt: str(row.last_used_at) || null,
      revoked: Boolean(str(row.revoked_at)),
    }))
);

export interface UserNotification {
  id: string;
  title: string;
  detail: string;
  category: string;
  read: boolean;
  date: string;
}

export const getUserNotifications = cache(async (userId: string): Promise<UserNotification[]> =>
  (await getNotifications())
    .filter((row) => str(row.user_id) === userId)
    .map((row) => ({
      id: str(row.id),
      title: str(row.title),
      detail: str(row.detail),
      category: str(row.category),
      read: bool(row.read),
      date: iso(row.created_at),
    }))
);

