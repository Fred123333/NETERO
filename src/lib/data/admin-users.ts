import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  defaultPermissions,
  type UserPermissions,
  type UserPlan,
  type UserRole,
  type UserStatus,
} from "@/lib/auth";
import { displayName } from "@/lib/format";

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  role: UserRole;
  plan: UserPlan;
  status: UserStatus;
  credits: number;
  twoFactorEnabled: boolean;
  permissions: UserPermissions;
  organization: string | null;
  location: string | null;
  bio: string | null;
  phone: string | null;
  website: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  projects: number;
}

export interface AdminProjectRecord {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  stack: string[];
  status: string;
  tone: string;
  createdAt: string;
  updatedAt: string;
}

type ProfileRow = Record<string, unknown>;

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function mapProfile(row: ProfileRow, projectCount: number): AdminUserRecord {
  const email = text(row.email) ?? "—";
  return {
    id: String(row.id),
    name: displayName(
      { full_name: text(row.full_name), username: text(row.username) },
      email
    ),
    email,
    username: text(row.username),
    avatarUrl: text(row.avatar_url),
    role: (row.role === "admin" ? "admin" : "user") as UserRole,
    plan: (["free", "pro", "lifetime"].includes(String(row.plan))
      ? String(row.plan)
      : "free") as UserPlan,
    status: (["active", "suspended", "pending"].includes(String(row.status))
      ? String(row.status)
      : "active") as UserStatus,
    credits: typeof row.credits === "number" ? row.credits : 0,
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    permissions: {
      ...defaultPermissions,
      ...((row.permissions as Partial<UserPermissions> | null) ?? {}),
    },
    organization: text(row.organization),
    location: text(row.location),
    bio: text(row.bio),
    phone: text(row.phone),
    website: text(row.website),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
    lastLoginAt: text(row.last_login_at),
    projects: projectCount,
  };
}

function mapProject(row: ProfileRow): AdminProjectRecord {
  return {
    id: String(row.id),
    name: String(row.name ?? "Projet"),
    description: text(row.description) ?? "",
    category: text(row.category) ?? "SaaS",
    version: text(row.version) ?? "v1.0",
    stack: Array.isArray(row.stack) ? row.stack.map(String) : [],
    status: text(row.status) ?? "brouillon",
    tone: text(row.tone) ?? "neutral",
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

export const getAdminUsers = cache(async (): Promise<AdminUserRecord[]> => {
  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: projects } = await supabase.from("projects").select("user_id");
  const counts = new Map<string, number>();
  (projects ?? []).forEach((row) => {
    const key = String((row as { user_id: unknown }).user_id);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  return (profiles ?? []).map((row) =>
    mapProfile(row as ProfileRow, counts.get(String((row as ProfileRow).id)) ?? 0)
  );
});

export const getAdminUser = cache(async (id: string): Promise<AdminUserRecord | null> => {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!data) return null;

  const { data: projects } = await supabase.from("projects").select("id").eq("user_id", id);
  return mapProfile(data as ProfileRow, (projects ?? []).length);
});

export const getAdminUserProjects = cache(
  async (userId: string): Promise<AdminProjectRecord[]> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    return (data ?? []).map((row) => mapProject(row as ProfileRow));
  }
);
