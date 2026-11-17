import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "user" | "admin";
export type UserPlan = "free" | "pro" | "lifetime";
export type UserStatus = "active" | "suspended" | "pending";

export interface UserPermissions {
  view: boolean;
  edit: boolean;
  add: boolean;
}

export interface UserNotifications {
  generation: boolean;
  boilerplates: boolean;
  security: boolean;
  weekly: boolean;
}

export interface UserPreferences {
  theme: "dark" | "light";
  language: string;
  density: string;
  notifications: UserNotifications;
}

export interface Profiles {
  id: string;
  email: string | null;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  location: string | null;
  website: string | null;
  organization: string | null;
  role: UserRole;
  plan: UserPlan;
  status: UserStatus;
  credits: number;
  two_factor_enabled: boolean;
  preferences: UserPreferences;
  permissions: UserPermissions;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getCurrentProfile = cache(async (): Promise<Profiles | null> => {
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

  return (data as Profiles | null) ?? null;
});

export async function requireUser(redirectTo = "/dashboard") {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/connexion?redirect=${encodeURIComponent(redirectTo)}`);
  }

  return user;
}

export async function requireAdmin() {
  const user = await requireUser("/admin");
  const profile = await getCurrentProfile();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  return { user, profile };
}

export const defaultPermissions: UserPermissions = {
  view: true,
  edit: true,
  add: true,
};

export const defaultPreferences: UserPreferences = {
  theme: "dark",
  language: "fr",
  density: "comfort",
  notifications: {
    generation: true,
    boilerplates: true,
    security: true,
    weekly: false,
  },
};

export function getPermissions(profile: Profiles | null): UserPermissions {
  return { ...defaultPermissions, ...(profile?.permissions ?? {}) };
}

export function getPreferences(profile: Profiles | null): UserPreferences {
  const stored = (profile?.preferences ?? {}) as Partial<UserPreferences>;
  return {
    ...defaultPreferences,
    ...stored,
    notifications: {
      ...defaultPreferences.notifications,
      ...(stored.notifications ?? {}),
    },
  };
}

export function can(
  profile: Profiles | null,
  action: keyof UserPermissions
): boolean {
  if (profile?.role === "admin" || profile?.status === "suspended") {
    return profile?.role === "admin";
  }
  return getPermissions(profile)[action];
}
