import type { Metadata } from "next";
import { connection } from "next/server";
import { PageHeader, StatusPill } from "@/components/dashboard/ui";
import { GeneratorWizard } from "@/components/dashboard/GeneratorWizard";
import { getCurrentProfile, requireUser } from "@/lib/auth";
import { getUserProjects } from "@/lib/data/user";
import { planLabel } from "@/lib/format";

export const metadata: Metadata = {
  title: "Générateur IA — NETERO",
};

export default async function GenerateurPage() {
  await connection();
  await requireUser();
  const [profile, projects] = await Promise.all([getCurrentProfile(), getUserProjects()]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Espace IA / Générateur"
        title="Générateur d’applications SaaS"
        description="Décrivez votre besoin, validez la spécification, puis générez une base de projet téléchargeable. Les crédits sont contrôlés côté serveur."
        actions={<StatusPill tone="success">Moteur NETERO</StatusPill>}
      />

      <GeneratorWizard
        initialCredits={profile?.credits ?? 0}
        plan={planLabel(profile?.plan)}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
      />
    </div>
  );
}
