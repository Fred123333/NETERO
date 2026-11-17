import { connection } from "next/server";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getCurrentProfile } from "@/lib/auth";
import { displayName, planLabel } from "@/lib/format";

export const instant = false;

export const metadata = {
  title: "Tableau de bord — NETERO",
  description: "Votre espace de travail NETERO : projets, boilerplates et générations IA.",
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const profile = await getCurrentProfile();
  const user = {
    name: displayName(profile),
    email: profile?.email ?? "",
    avatarUrl: profile?.avatar_url ?? null,
    plan: planLabel(profile?.plan),
    credits: profile?.credits ?? 0,
    role: profile?.role ?? "user",
  };

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
