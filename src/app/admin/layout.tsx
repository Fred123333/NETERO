import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { displayName } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";

export const instant = false;

export const metadata: Metadata = {
  title: "Administration — NETERO",
  description: "Console d'administration NETERO : utilisateurs, abonnements, paiements, boilerplates et moteur IA.",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const { profile } = await requireAdmin();

  const admin = {
    name: displayName(profile, profile?.email),
    email: profile?.email ?? "—",
  };

  return <AdminShell admin={admin}>{children}</AdminShell>;
}
