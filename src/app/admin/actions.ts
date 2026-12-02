"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { defaultAdminSettings, type AdminSettings } from "@/lib/data/platform";
import { createBoilerplateJob, runBoilerplateJob } from "@/lib/agent/boilerplate/run";
import { boilerplateSpecSchema } from "@/lib/agent/boilerplate/schema";

export interface AdminActionState {
  ok: boolean;
  message: string;
}

const failure = (message: string): AdminActionState => ({ ok: false, message });
const success = (message: string): AdminActionState => ({ ok: true, message });
const field = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

async function adminContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const profile = await requireAdmin();
  if (!profile) return null;
  return { supabase, user, profile };
}

function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/abonnements");
  revalidatePath("/admin/paiements");
  revalidatePath("/admin/boilerplates");
  revalidatePath("/admin/moteur-ia");
  revalidatePath("/admin/notifications");
  revalidatePath("/admin/parametres");
  revalidatePath("/admin/projets");
  revalidatePath("/admin/statistiques");
  revalidatePath("/admin/utilisateurs");
  revalidatePath("/dashboard/boilerplates");
}

export async function refreshDashboard(): Promise<void> {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/abonnement");
  revalidatePath("/dashboard/projets");
  revalidatePath("/dashboard/historique");
  revalidatePath("/dashboard/favoris");
  revalidatePath("/dashboard/cli");
  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard/parametres");
  revalidatePath("/dashboard/compte");
}

export async function saveAdminSettings(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const settings: AdminSettings = {
    ...defaultAdminSettings,
    platformName: field(formData, "platformName") || "NETERO",
    supportEmail: field(formData, "supportEmail") || ctx.user.email || "",
    platformUrl: field(formData, "platformUrl"),
    timezone: field(formData, "timezone") || defaultAdminSettings.timezone,
    maintenance: formData.get("maintenance") === "on",
    require2fa: formData.get("require2fa") === "on",
    ssoEnforced: formData.get("ssoEnforced") === "on",
    ipAllowlist: field(formData, "ipAllowlist"),
    sessionTimeout: field(formData, "sessionTimeout") || defaultAdminSettings.sessionTimeout,
    alerts: {
      security: formData.get("alertSecurity") === "on",
      payments: formData.get("alertPayments") === "on",
      ai: formData.get("alertAi") === "on",
      weekly: formData.get("alertWeekly") === "on",
      marketing: formData.get("alertMarketing") === "on",
    },
  };

  const { error } = await ctx.supabase.from("platform_settings").upsert({
    key: "general",
    value: settings,
    updated_at: new Date().toISOString(),
    updated_by: ctx.user.id,
  });
  if (error) return failure(`Enregistrement impossible : ${error.message}`);
  revalidatePath("/admin/parametres");
  return success("Paramètres enregistrés.");
}

export async function generateAdminApiKey(): Promise<AdminActionState & { key?: string }> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const raw = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const key = `ntro_${raw}`;
  const prefix = `${key.slice(0, 12)}…`;

  await ctx.supabase.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("user_id", ctx.user.id).is("revoked_at", null);
  const { error } = await ctx.supabase.from("api_keys").insert({
    user_id: ctx.user.id,
    name: "Admin Console",
    key_prefix: prefix,
  });
  if (error) return failure(`Génération impossible : ${error.message}`);
  revalidatePath("/admin/parametres");
  return { ok: true, message: "Clé API générée.", key };
}

export async function createManualSubscription(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const client = field(formData, "client");
  const email = field(formData, "email").toLowerCase();
  const plan = field(formData, "plan") || "Licence Pro";
  const amount = Number(field(formData, "amount")) || 0;
  if (!client || !email) return failure("Le client et l'email sont obligatoires.");

  const license = `NTR-${plan.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`;
  const { error } = await ctx.supabase.from("subscriptions").insert({
    client,
    email,
    plan,
    seats: field(formData, "seats") || "1 siège",
    license,
    amount,
    status: "Actif",
    start_date: new Date().toISOString(),
  });
  if (error) return failure(`Création impossible : ${error.message}`);
  revalidateAdmin();
  return success("Licence créée.");
}

export async function updateSubscriptionStatus(
  id: string,
  status: "Actif" | "Expiré" | "Annulé"
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const { error } = await ctx.supabase.from("subscriptions").update({ status }).eq("id", id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);
  revalidateAdmin();
  return success("Licence mise à jour.");
}

export async function createManualPayment(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const client = field(formData, "client");
  const email = field(formData, "email").toLowerCase();
  const amount = Number(field(formData, "amount"));
  if (!client || !email || !Number.isFinite(amount)) return failure("Client, email et montant sont obligatoires.");
  const { error } = await ctx.supabase.from("payments").insert({
    client,
    email,
    product: field(formData, "product") || "Licence Pro",
    amount,
    method: field(formData, "method") || "Carte",
    status: field(formData, "status") || "Réussi",
  });
  if (error) return failure(`Enregistrement impossible : ${error.message}`);
  revalidateAdmin();
  return success("Transaction enregistrée.");
}

export async function createAdminNotification(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const title = field(formData, "title");
  const detail = field(formData, "detail");
  if (!title) return failure("Le titre est obligatoire.");
  const { error } = await ctx.supabase.from("platform_notifications").insert({
    title,
    detail,
    category: field(formData, "category") || "Système",
    tone: field(formData, "tone") || "info",
    read: false,
  });
  if (error) return failure(`Envoi impossible : ${error.message}`);
  revalidatePath("/admin/notifications");
  return success("Notification publiée.");
}

export async function markAdminNotificationRead(id: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const { error } = await ctx.supabase.from("platform_notifications").update({ read: true }).eq("id", id);
  if (error) return failure(`Action impossible : ${error.message}`);
  revalidatePath("/admin/notifications");
  return success("Notification marquée comme lue.");
}

export async function deleteAdminNotification(id: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const { error } = await ctx.supabase.from("platform_notifications").delete().eq("id", id);
  if (error) return failure(`Suppression impossible : ${error.message}`);
  revalidatePath("/admin/notifications");
  return success("Notification supprimée.");
}

export async function saveAiModelEnabled(id: string, enabled: boolean): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const { error } = await ctx.supabase.from("ai_models").update({ enabled }).eq("id", id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);
  revalidatePath("/admin/moteur-ia");
  return success(enabled ? "Modèle activé." : "Modèle désactivé.");
}

export async function createAiModel(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const id = field(formData, "id").toLowerCase().replace(/\s+/g, "-");
  const name = field(formData, "name");
  if (!id || !name) return failure("L'identifiant et le nom sont obligatoires.");
  const { error } = await ctx.supabase.from("ai_models").insert({
    id,
    name,
    engine: field(formData, "engine"),
    runtime: field(formData, "runtime"),
    input_cost: Number(field(formData, "inputCost")) || 0,
    output_cost: Number(field(formData, "outputCost")) || 0,
    status: "En ligne",
    uptime: "100 %",
    fallback: field(formData, "fallback"),
    enabled: true,
  });
  if (error) return failure(`Création impossible : ${error.message}`);
  revalidatePath("/admin/moteur-ia");
  return success("Modèle ajouté.");
}

export async function saveBoilerplate(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const id = field(formData, "id").toLowerCase().replace(/\s+/g, "-");
  const title = field(formData, "title");
  if (!id || !title) return failure("L'identifiant et le titre sont obligatoires.");
  const stack = field(formData, "stack").split(",").map((item) => item.trim()).filter(Boolean);
  const { error } = await ctx.supabase.from("boilerplates").upsert({
    id,
    title,
    repo: field(formData, "repo"),
    category: field(formData, "category") || "SaaS",
    stack,
    version: field(formData, "version") || "v1.0",
    tag: field(formData, "tag"),
    price: Number(field(formData, "price")) || 0,
    status: field(formData, "status") || "Brouillon",
    thumbnail: field(formData, "thumbnail"),
    updated_at: new Date().toISOString(),
  });
  if (error) return failure(`Enregistrement impossible : ${error.message}`);
  revalidateAdmin();
  return success("Boilerplate enregistré.");
}

export async function deleteBoilerplate(id: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const { error } = await ctx.supabase.from("boilerplates").delete().eq("id", id);
  if (error) return failure(`Suppression impossible : ${error.message}`);
  revalidateAdmin();
  return success("Boilerplate supprimé.");
}

export async function createGenerationRun(
  prompt: string,
  projectId: string | null
): Promise<AdminActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure("Votre session a expiré.");
  if (!prompt.trim()) return failure("Décrivez le projet à générer.");

  const { error } = await supabase.from("generation_runs").insert({
    user_id: user.id,
    project_id: projectId,
    prompt: prompt.trim(),
    status: "terminé",
    model: "netero-engine",
    duration_seconds: 0,
    credits: 0,
    files: 0,
    created_at: new Date().toISOString(),
  });
  if (error) return failure(`Génération impossible : ${error.message}`);
  refreshDashboard();
  return success("Génération enregistrée dans votre historique.");
}

export async function toggleFavorite(boilerplateId: string): Promise<AdminActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure("Votre session a expiré.");

  const { data: existing } = await supabase
    .from("favorites")
    .select("boilerplate_id")
    .eq("user_id", user.id)
    .eq("boilerplate_id", boilerplateId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("boilerplate_id", boilerplateId);
    if (error) return failure(`Action impossible : ${error.message}`);
    refreshDashboard();
    return success("Retiré des favoris.");
  }

  const { error } = await supabase.from("favorites").insert({ user_id: user.id, boilerplate_id: boilerplateId });
  if (error) return failure(`Action impossible : ${error.message}`);
  refreshDashboard();
  return success("Ajouté aux favoris.");
}

export async function revokeApiKey(id: string): Promise<AdminActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure("Votre session a expiré.");
  const { error } = await supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return failure(`Révocation impossible : ${error.message}`);
  refreshDashboard();
  revalidatePath("/dashboard/cli");
  return success("Clé révoquée.");
}

export async function createUserApiKey(name: string): Promise<AdminActionState & { key?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure("Votre session a expiré.");
  const raw = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const key = `ntro_${raw}`;
  const prefix = `${key.slice(0, 12)}…`;
  const { error } = await supabase.from("api_keys").insert({
    user_id: user.id,
    name: name.trim() || "CLI",
    key_prefix: prefix,
  });
  if (error) return failure(`Création impossible : ${error.message}`);
  refreshDashboard();
  revalidatePath("/dashboard/cli");
  return { ok: true, message: "Clé créée.", key };
}

export async function startBoilerplateForge(
  _previous: AdminActionState & { jobId?: string },
  formData: FormData
): Promise<AdminActionState & { jobId?: string }> {
  const ctx = await adminContext();
  if (!ctx) return { ...failure("Accès réservé aux administrateurs.") };

  const spec = {
    title: field(formData, "title"),
    slug: field(formData, "slug").toLowerCase(),
    category: field(formData, "category"),
    description: field(formData, "description"),
    targetAudience: field(formData, "targetAudience"),
    features: field(formData, "features").split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean),
    stack: field(formData, "stack").split(",").map((s) => s.trim()).filter(Boolean),
  };

  const parsed = boilerplateSpecSchema.safeParse(spec);
  if (!parsed.success) {
    return { ...failure(parsed.error.issues[0]?.message ?? "Spécification invalide.") };
  }

  let jobId: string;
  try {
    jobId = await createBoilerplateJob(parsed.data, ctx.user.id);
  } catch (err) {
    return { ...failure(err instanceof Error ? err.message : "Impossible de créer le job.") };
  }

  try {
    await runBoilerplateJob(jobId);
  } catch (err) {
    revalidatePath("/admin/boilerplates");
    return { ok: false, message: err instanceof Error ? err.message : "Génération échouée.", jobId };
  }

  revalidateAdmin();
  return { ok: true, message: "Boilerplate généré. Prêt à être publié en brouillon.", jobId };
}

export async function publishBoilerplateJob(jobId: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const { data, error } = await ctx.supabase.from("boilerplate_jobs").select("*").eq("id", jobId).single();
  if (error || !data) return failure(error?.message ?? "Job introuvable.");
  const job = data as { status: string; spec: { title?: string; slug?: string; category?: string; stack?: string[]; description?: string } ; blueprint: { summary?: string } | null };

  if (job.status !== "done") return failure("Le job doit être terminé avant publication.");

  const spec = job.spec ?? {};
  const slug = String(spec.slug || "").trim();
  const title = String(spec.title || slug);
  if (!slug) return failure("Slug manquant.");

  const { error: upsertError } = await ctx.supabase.from("boilerplates").upsert({
    id: slug,
    title,
    repo: "",
    category: String(spec.category || "SaaS"),
    stack: Array.isArray(spec.stack) ? spec.stack : [],
    version: "v1.0",
    tag: "AI",
    price: 0,
    status: "Brouillon",
    thumbnail: "",
    source: "ai",
    job_id: jobId,
    updated_at: new Date().toISOString(),
  });
  if (upsertError) return failure(`Publication impossible : ${upsertError.message}`);
  revalidateAdmin();
  return success("Boilerplate publié en brouillon dans le catalogue.");
}