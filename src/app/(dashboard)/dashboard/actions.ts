"use server";

import { revalidatePath } from "next/cache";
import {
  can,
  type Profiles,
  type UserRole,
  type UserStatus,
} from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  emailSchema,
  passwordSchema,
  permissionsSchema,
  preferencesSchema,
  profileSchema,
  projectSchema,
} from "@/lib/validation/user";

export type ActionState = { ok: boolean; message: string };

const success = (message: string): ActionState => ({ ok: true, message });
const failure = (message: string): ActionState => ({ ok: false, message });

async function context() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return { supabase, user, profile: (data as Profiles | null) };
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function refreshWorkspace() {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin/utilisateurs", "layout");
}

export async function saveProfile(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La modification du profil n'est pas autorisée.");

  const parsed = profileSchema.safeParse({
    fullName: field(formData, "fullName"),
    username: field(formData, "username"),
    bio: field(formData, "bio"),
    phone: field(formData, "phone"),
    location: field(formData, "location"),
    website: field(formData, "website"),
    organization: field(formData, "organization"),
  });

  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Données invalides.");
  }

  const { error } = await ctx.supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      username: parsed.data.username,
      bio: parsed.data.bio,
      phone: parsed.data.phone,
      location: parsed.data.location,
      website: parsed.data.website,
      organization: parsed.data.organization,
      updated_at: new Date().toISOString(),
    })
    .eq("id", ctx.user.id);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Profil mis à jour.");
}

export async function updateEmail(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La modification n'est pas autorisée.");

  const parsed = emailSchema.safeParse(field(formData, "email"));
  if (!parsed.success) return failure("Adresse email invalide.");

  const { error } = await ctx.supabase.auth.updateUser({ email: parsed.data });
  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Demande de changement d'email envoyée. Vérifiez votre boîte mail.");
}

export async function updatePassword(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");

  const currentPassword = field(formData, "currentPassword");
  const providers = ctx.user.app_metadata?.providers ?? [];

  if (providers.includes("email") && !currentPassword) {
    return failure("Le mot de passe actuel est requis.");
  }

  if (currentPassword) {
    if (!ctx.user.email) return failure("Adresse email introuvable.");
    const { error } = await ctx.supabase.auth.signInWithPassword({
      email: ctx.user.email,
      password: currentPassword,
    });
    if (error) return failure("Mot de passe actuel incorrect.");
  }

  const parsed = passwordSchema.safeParse(field(formData, "newPassword"));
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Mot de passe invalide.");
  }

  const { error } = await ctx.supabase.auth.updateUser({ password: parsed.data });
  if (error) return failure(error.message);

  return success("Mot de passe mis à jour.");
}

export async function uploadAvatar(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La modification du profil n'est pas autorisée.");

  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) {
    return failure("Choisissez une image à téléverser.");
  }
  if (file.size > 2 * 1024 * 1024) return failure("L'image ne doit pas dépasser 2 Mo.");
  if (!file.type.startsWith("image/")) return failure("Format d'image non pris en charge.");

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
  const path = `${ctx.user.id}/avatar-${Date.now()}.${extension}`;
  const { error: uploadError } = await ctx.supabase.storage
    .from("avatars")
    .upload(path, await file.arrayBuffer(), {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) return failure(uploadError.message);

  const { data: publicUrl } = ctx.supabase.storage.from("avatars").getPublicUrl(path);
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ avatar_url: publicUrl.publicUrl })
    .eq("id", ctx.user.id);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Photo de profil mise à jour.");
}

export async function removeAvatar(
  _previous: ActionState,
  _formData: FormData
): Promise<ActionState> {
  void _previous;
  void _formData;
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La modification du profil n'est pas autorisée.");

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", ctx.user.id);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Photo de profil retirée.");
}

const projectTone: Record<string, "success" | "warning" | "info" | "neutral" | "danger"> = {
  brouillon: "neutral",
  staging: "warning",
  production: "success",
};

export async function createProject(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "add")) return failure("L'ajout de projet n'est pas autorisé.");

  const parsed = projectSchema.safeParse({
    name: field(formData, "name"),
    description: field(formData, "description"),
    category: field(formData, "category"),
    version: field(formData, "version") || "v1.0",
    stack: field(formData, "stack"),
    status: field(formData, "status"),
  });

  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Données invalides.");
  }

  const { name, description, category, version, status } = parsed.data;
  const { error } = await ctx.supabase.from("projects").insert({
    user_id: ctx.user.id,
    name,
    description,
    category,
    version,
    status,
    tone: projectTone[status],
    stack: parsed.data.stack
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  });

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Projet ajouté.");
}

export async function updateProject(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La modification n'est pas autorisée.");

  const parsed = projectSchema.safeParse({
    id: field(formData, "id"),
    name: field(formData, "name"),
    description: field(formData, "description"),
    category: field(formData, "category"),
    version: field(formData, "version") || "v1.0",
    stack: field(formData, "stack"),
    status: field(formData, "status"),
  });

  if (!parsed.success || !parsed.data.id) {
    return failure(parsed.success ? "Projet introuvable." : (parsed.error.issues[0]?.message ?? "Données invalides."));
  }

  const { id, name, description, category, version, status } = parsed.data;
  const { error } = await ctx.supabase
    .from("projects")
    .update({
      name,
      description,
      category,
      version,
      status,
      tone: projectTone[status],
      stack: parsed.data.stack
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    })
    .eq("id", id)
    .eq("user_id", ctx.user.id);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Projet mis à jour.");
}

export async function deleteProject(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La suppression n'est pas autorisée.");

  const id = field(formData, "id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return failure("Projet introuvable.");

  const { error } = await ctx.supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("user_id", ctx.user.id);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Projet supprimé.");
}

export async function savePreferences(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (!can(ctx.profile, "edit")) return failure("La modification n'est pas autorisée.");

  const parsed = preferencesSchema.safeParse({
    theme: field(formData, "theme"),
    language: field(formData, "language"),
    density: field(formData, "density"),
    notifications: {
      generation: formData.has("generation"),
      boilerplates: formData.has("boilerplates"),
      security: formData.has("security"),
      weekly: formData.has("weekly"),
    },
  });

  if (!parsed.success) return failure("Préférences invalides.");

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ preferences: parsed.data })
    .eq("id", ctx.user.id);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Préférences enregistrées.");
}

export async function updatePermissions(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (ctx.profile?.role !== "admin") return failure("Accès réservé aux administrateurs.");

  const parsed = permissionsSchema.safeParse({
    userId: field(formData, "userId"),
    view: formData.has("view"),
    edit: formData.has("edit"),
    add: formData.has("add"),
  });

  if (!parsed.success) return failure("Permissions invalides.");

  const { userId, ...permissions } = parsed.data;
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ permissions })
    .eq("id", userId);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success("Permissions mises à jour.");
}

export async function setUserStatus(
  userId: string,
  status: UserStatus
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (ctx.profile?.role !== "admin") return failure("Accès réservé aux administrateurs.");

  if (!["active", "suspended", "pending"].includes(status)) {
    return failure("Statut invalide.");
  }
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return failure("Utilisateur introuvable.");

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ status })
    .eq("id", userId);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success(status === "suspended" ? "Compte suspendu." : "Compte réactivé.");
}

export async function setUserRole(
  userId: string,
  role: UserRole
): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return failure("Votre session a expiré. Reconnectez-vous.");
  if (ctx.profile?.role !== "admin") return failure("Accès réservé aux administrateurs.");

  if (role !== "admin" && role !== "user") return failure("Rôle invalide.");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return failure("Utilisateur introuvable.");
  if (userId === ctx.user.id && role !== "admin") {
    return failure("Vous ne pouvez pas retirer votre propre rôle administrateur.");
  }

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId);

  if (error) return failure(error.message);

  refreshWorkspace();
  return success(role === "admin" ? "Rôle administrateur accordé." : "Rôle utilisateur rétabli.");
}
