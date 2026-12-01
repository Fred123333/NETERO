import { connection } from "next/server";
import { getCurrentProfile, can } from "@/lib/auth";
import { getUserProjects } from "@/lib/data/user";
import { ProjectsManager } from "@/components/dashboard/ProjectsManager";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const instant = false;

export const metadata = {
  title: "Projets — NETERO",
  description: "Gérez vos projets et boilerplates générés avec NETERO.",
};

export default async function ProjectsPage() {
  await connection();
  const profile = await getCurrentProfile();
  const projects = await getUserProjects();
  const t = createTranslator(await getLang());

  if (!can(profile, "view")) {
    return (
      <Panel className="p-8 text-center">
        <h1 className="font-headline-md text-headline-md font-bold text-on-surface">
          {t("Accès aux projets non autorisé")}
        </h1>
        <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">
          {t("Contactez votre administrateur pour obtenir le droit de consulter les projets.")}
        </p>
      </Panel>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow={t("Workspace / Projets")}
        title={t("Vos projets")}
        description={t("Créez, suivez et organisez les générations liées à votre compte NETERO.")}
      />
      <ProjectsManager
        projects={projects}
        canAdd={can(profile, "add")}
        canEdit={can(profile, "edit")}
      />
    </div>
  );
}
