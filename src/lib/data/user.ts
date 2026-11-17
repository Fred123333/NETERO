import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface UserProject {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  stack: string[];
  status: string;
  tone: "success" | "warning" | "info" | "neutral" | "danger";
  createdAt: string;
  updatedAt: string;
}

export const getUserProjects = cache(async (): Promise<UserProject[]> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    description: typeof row.description === "string" ? row.description : "",
    category: typeof row.category === "string" ? row.category : "SaaS",
    version: typeof row.version === "string" ? row.version : "v1.0",
    stack: Array.isArray(row.stack) ? row.stack.map(String) : [],
    status: typeof row.status === "string" ? row.status : "brouillon",
    tone: (["success", "warning", "info", "neutral", "danger"].includes(String(row.tone))
      ? String(row.tone)
      : "neutral") as UserProject["tone"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
});
