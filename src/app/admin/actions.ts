"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export type AdminActionState = { ok: boolean; message: string; value?: string };

const success = (message: string, value?: string): AdminActionState => ({ ok: true, message, value });
const failure = (message: string): AdminActionState => ({ ok: false, message });

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function checkbox(formData: FormData, name: string) {
  return formData.get(name) === "on" || formData.get(name) === "true";
}

function revalidateAdmin() {
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard", "layout");
}

async function adminContext() {
  try {
    return await requireAdmin();
  } catch {
    return null;
  }
}

export async function saveAdminSettings(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const supportEmail = field(formData, "supportEmail").trim();
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
    return failure("L'adresse email de support est invalide.");
  }

  const value = {
    platformName: field(formData, "platformName").trim() || "NETERO",
    supportEmail,
    platformUrl: field(formData, "platformUrl").trim(),
    timezone: field(formData, "timezone"),
    maintenance: checkbox(formData, "maintenance"),
    require2fa: checkbox(formData, "require2fa"),
    ssoEnforced: checkbox(formData, "ssoEnforced"),
    ipAllowlist: field(formData, "ipAllowlist").trim(),
    sessionTimeout: field(formData, "sessionTimeout"),
    alerts: {
      security: checkbox(formData, "alertSecurity"),
      payments: checkbox(formData, "alertPayments"),
      ai: checkbox(formData, "alertAi"),
      weekly: checkbox(formData, "alertWeekly"),
      marketing: checkbox(formData, "alertMarketing"),
    },
  };

  const supabase = await createClient();
  const { error: upsertError } = await supabase
    .from("platform_settings")
    .upsert(
      { key: "general", value, updated_at: new Date().toISOString(), updated_by: ctx.user.id },
      { onConflict: "key" }
    );

  if (upsertError) return failure(`Enregistrement impossible : ${upsertError.message}`);
  revalidateAdmin();
  return success("Paramètres enregistrés dans la base de données.");
}

export async function saveAdminProfile(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const fullName = field(formData, "fullName").trim();
  const email = field(formData, "email").trim();
  if (!fullName) return failure("Le nom affiché est obligatoire.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return failure("L'adresse email est invalide.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, updated_at: new Date().toISOString() })
    .eq("id", ctx.user.id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);

  revalidateAdmin();
  return success("Profil administrateur mis à jour.");
}

export async function createAdminApiKey(): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const secret = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const prefix = `netero_live_sk_${secret}`;

  const supabase = await createClient();
  const { error } = await supabase.from("api_keys").insert({
    user_id: ctx.user.id,
    name: "Console admin",
    key_prefix: prefix,
    created_at: new Date().toISOString(),
  });
  if (error) return failure(`Génération impossible : ${error.message}`);
  revalidateAdmin();
  return success("Clé générée. Copiez-la maintenant.", prefix);
}

export async function revokeAdminApiKey(id: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", ctx.user.id);
  if (error) return failure(`Révocation impossible : ${error.message}`);
  revalidateAdmin();
  return success("Clé révoquée.");
}

export async function createSubscription(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");

  const client = field(formData, "client").trim();
  const email = field(formData, "email").trim();
  const plan = field(formData, "plan").trim();
  const amount = Number(field(formData, "amount"));
  if (!client || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !plan || !Number.isFinite(amount) || amount < 0) {
    return failure("Vérifiez le titulaire, l'email, la formule et le montant.");
  }

  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  const supabase = await createClient();
  const { error } = await supabase.from("subscriptions").insert({
    client,
    email,
    plan,
    seats: field(formData, "seats") || "1 siège",
    license: `NET-${suffix}`,
    amount,
    status: "Actif",
    start_date: new Date().toISOString(),
  });
  if (error) return failure(`Création impossible : ${error.message}`);
  revalidateAdmin();
  return success(`Licence NET-${suffix} créée.`);
}

export async function setSubscriptionStatus(id: string, status: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  if (!["Actif", "Expiré", "Annulé"].includes(status)) return failure("Statut invalide.");
  const supabase = await createClient();
  const { error } = await supabase.from("subscriptions").update({ status }).eq("id", id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);
  revalidateAdmin();
  return success("Statut de la licence mis à jour.");
}

export async function createPayment(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const client = field(formData, "client").trim();
  const email = field(formData, "email").trim();
  const product = field(formData, "product").trim();
  const amount = Number(field(formData, "amount"));
  if (!client || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !product || !Number.isFinite(amount) || amount <= 0) {
    return failure("Vérifiez le client, le produit et le montant.");
  }
  const supabase = await createClient();
  const { error } = await supabase.from("payments").insert({
    client,
    email,
    product,
    amount,
    method: field(formData, "method") || "Carte",
    status: "Réussi",
    created_at: new Date().toISOString(),
  });
  if (error) return failure(`Enregistrement impossible : ${error.message}`);
  revalidateAdmin();
  return success("Paiement enregistré.");
}

export async function createNotification(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const title = field(formData, "title").trim();
  const detail = field(formData, "detail").trim();
  if (!title) return failure("Le titre est obligatoire.");
  const supabase = await createClient();
  const { error } = await supabase.from("platform_notifications").insert({
    title,
    detail,
    category: field(formData, "category") || "Système",
    tone: field(formData, "tone") || "info",
    read: false,
    created_at: new Date().toISOString(),
  });
  if (error) return failure(`Création impossible : ${error.message}`);
  revalidateAdmin();
  return success("Notification publiée.");
}

export async function setNotificationRead(id: string, read: boolean): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("platform_notifications")
    .update({ read })
    .eq("id", id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);
  revalidateAdmin();
  return success(read ? "Notification marquée comme lue." : "Notification marquée comme non lue.");
}

export async function deleteNotification(id: string): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const supabase = await createClient();
  const { error } = await supabase.from("platform_notifications").delete().eq("id", id);
  if (error) return failure(`Suppression impossible : ${error.message}`);
  revalidateAdmin();
  return success("Notification supprimée.");
}

export async function setAiModelEnabled(id: string, enabled: boolean): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const supabase = await createClient();
  const { error } = await supabase.from("ai_models").update({ enabled }).eq("id", id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);
  revalidateAdmin();
  return success(enabled ? "Modèle activé." : "Modèle désactivé.");
}

export async function createAiModel(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const id = field(formData, "id").trim().toLowerCase().replace(/\s+/g, "-");
  const name = field(formData, "name").trim();
  if (!id || !name) return failure("L'identifiant et le nom sont obligatoires.");
  const supabase = await createClient();
  const { error } = await supabase.from("ai_models").insert({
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
  revalidateAdmin();
  return success("Modèle ajouté.");
}

export async function saveBoilerplate(
  _previous: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await adminContext();
  if (!ctx) return failure("Accès réservé aux administrateurs.");
  const id = field(formData, "id").trim().toLowerCase().replace(/\s+/g, "-");
  const title = field(formData, "title").trim();
  if (!id || !title) return failure("L'identifiant et le titre sont obligatoires.");
  const supabase = await createClient();
  const stack = field(formData, "stack").split(",").map((item) => item.trim()).filter(Boolean);
  const { error } = await supabase.from("boilerplates").upsert({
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
  const supabase = await createClient();
  const { error } = await supabase.from("boilerplates").delete().eq("id", id);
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
    if (error) return failure(`Suppression impossible : ${error.message}`);
    refreshDashboard();
    return success("Retiré des favoris.");
  }
  const { error } = await supabase
    .from("favorites")
    .insert({ user_id: user.id, boilerplate_id: boilerplateId });
  if (error) return failure(`Ajout impossible : ${error.message}`);
  refreshDashboard();
  return success("Ajouté aux favoris.");
}

export async function createUserApiKey(name: string): Promise<AdminActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure("Votre session a expiré.");

  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  const secret = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { error } = await supabase.from("api_keys").insert({
    user_id: user.id,
    name: name.trim() || "CLI",
    key_prefix: `netero_live_sk_${secret}`,
    created_at: new Date().toISOString(),
  });
  if (error) return failure(`Génération impossible : ${error.message}`);
  refreshDashboard();
  return success("Clé générée.", `netero_live_sk_${secret}`);
}

export async function revokeUserApiKey(id: string): Promise<AdminActionState> {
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
  return success("Clé révoquée.");
}

export async function markUserNotificationRead(id: string): Promise<AdminActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure("Votre session a expiré.");
  const { error } = await supabase
    .from("platform_notifications")
    .update({ read: true })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return failure(`Mise à jour impossible : ${error.message}`);
  refreshDashboard();
  return success("Notification marquée comme lue.");
}

function refreshDashboard() {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");
}
