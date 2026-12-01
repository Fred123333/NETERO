import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Boxes,
  Clock,
  Cpu,
  Database,
  GitBranch,
  Server,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { EmptyHint, PageHeader, Panel, PanelHeader, StatTile, StatusPill, type Tone } from "@/components/dashboard/ui";
import { requireUser } from "@/lib/auth";
import { getRuns } from "@/lib/data/platform";
import { getUserProjects } from "@/lib/data/user";
import { formatDate, formatDateTime } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Détail du projet — NETERO",
};

export const instant = false;

function num(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toneOf(status: string): Tone {
  const value = status.toLowerCase();
  if (/(termin|succ|réuss|reuss|done|complete|production)/.test(value)) return "success";
  if (/(cours|running|pending|attente|encours|staging)/.test(value)) return "warning";
  if (/(échec|echec|fail|error|erreur|annul)/.test(value)) return "danger";
  return "neutral";
}

export default async function ProjetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const user = await requireUser();
  const { id } = await params;
  const t = createTranslator(await getLang());
  const [projects, runRows] = await Promise.all([getUserProjects(), getRuns()]);

  const project = projects.find((item) => item.id === id);
  if (!project) notFound();

  const runs = runRows
    .filter((row) => String(row.user_id) === user.id && String(row.project_id) === id)
    .map((row) => ({
      id: String(row.id),
      prompt: String(row.prompt ?? ""),
      status: String(row.status ?? "terminé"),
      model: String(row.model ?? "netero-engine"),
      duration: num(row.duration_seconds),
      credits: num(row.credits),
      files: num(row.files),
      createdAt: String(row.created_at ?? ""),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const creditsUsed = runs.reduce((sum, run) => sum + run.credits, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link
        href="/dashboard/projets"
        className="inline-flex items-center gap-1.5 font-label-sm text-[12px] font-medium text-on-surface-variant transition-colors hover:text-primary-text cursor-pointer"
      >
        <ArrowLeft size={14} />
        {t("Retour aux projets")}
      </Link>

      <PageHeader
        eyebrow={t("Mes projets / Détail")}
        title={project.name}
        description={project.description || t("Aucune description enregistrée pour ce projet.")}
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusPill tone={project.tone}>{t(project.status)}</StatusPill>
        <StatusPill tone="warning">{project.version}</StatusPill>
        <StatusPill tone="neutral">{project.category}</StatusPill>
        <span className="inline-flex items-center gap-1.5 font-body-sm text-[11px] text-on-surface-variant">
          <GitBranch size={12} />
          {project.id}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile
          label={t("Statut")}
          value={t(project.status)}
          hint={t("enregistré dans votre workspace")}
          icon={<Activity size={16} />}
          accent
        />
        <StatTile
          label={t("Exécutions liées")}
          value={String(runs.length)}
          hint={t("générations rattachées")}
          icon={<Cpu size={16} />}
        />
        <StatTile
          label={t("Crédits consommés")}
          value={String(creditsUsed)}
          hint={t("sur ce projet")}
          icon={<Zap size={16} />}
        />
        <StatTile
          label={t("Version")}
          value={project.version}
          hint={t("mise à jour le {date}", { date: formatDate(project.updatedAt) })}
          icon={<Sparkles size={16} />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel>
            <PanelHeader
              title={t("Exécutions du projet")}
              description={t("Générations enregistrées avec ce projet comme cible.")}
              icon={<Terminal size={18} />}
              action={
                <StatusPill tone="neutral">
                  {runs.length} {t(runs.length > 1 ? "exécutions" : "exécution")}
                </StatusPill>
              }
            />
            {runs.length === 0 ? (
              <EmptyHint>{t("Aucune exécution enregistrée pour ce projet.")}</EmptyHint>
            ) : (
              <div className="divide-y divide-outline-variant/15">
                {runs.map((run) => (
                  <div key={run.id} className="px-5 py-4 transition-colors hover:bg-surface-container-high">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label-md text-[13px] font-bold text-on-surface">
                        {run.prompt || t("Génération sans description")}
                      </span>
                      <StatusPill tone={toneOf(run.status)}>{t(run.status)}</StatusPill>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 font-body-sm text-[11px] text-on-surface-variant">
                      <span className="rounded border border-outline-variant/30 bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px]">
                        {run.model}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {formatDateTime(run.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Zap size={11} className="text-primary-text" />
                        {run.credits} {t("crédits")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Terminal size={11} />
                        {run.files} {t("fichiers")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Activity size={11} />
                        {run.duration} s
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader
              title={t("Stack & technologies")}
              description={t("Technologies enregistrées sur la fiche projet.")}
              icon={<Database size={18} />}
            />
            {project.stack.length === 0 ? (
              <EmptyHint>{t("Aucune technologie renseignée pour ce projet.")}</EmptyHint>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 p-5 sm:grid-cols-3">
                {project.stack.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/25 bg-surface-container-lowest px-2 py-1.5 font-code text-[10px] text-on-surface-variant"
                  >
                    <Boxes size={11} className="text-primary-text" />
                    {item}
                  </span>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title={t("Informations projet")} icon={<Server size={18} />} />
            <div className="divide-y divide-outline-variant/15">
              {[
                { label: "Nom", value: project.name },
                { label: "Description", value: project.description || "—" },
                { label: "Catégorie", value: project.category },
                { label: "Version", value: project.version },
                { label: "Statut", value: project.status },
                { label: "Créé le", value: formatDate(project.createdAt) },
                { label: "Mis à jour le", value: formatDate(project.updatedAt) },
                { label: "Identifiant", value: project.id },
              ].map((row) => (
                <div key={row.label} className="flex flex-col gap-1 px-5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span className="font-body-sm text-[11px] text-on-surface-variant">{t(row.label)}</span>
                  <span className="break-words font-code text-[10px] text-on-surface sm:max-w-45 sm:text-right">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={t("Activité")} icon={<Activity size={18} />} />
            <div className="divide-y divide-outline-variant/15">
              {[
                { label: "Première génération", value: runs.length > 0 ? formatDateTime(runs[runs.length - 1].createdAt) : "—" },
                { label: "Dernière génération", value: runs.length > 0 ? formatDateTime(runs[0].createdAt) : "—" },
                { label: "Fichiers générés", value: String(runs.reduce((sum, run) => sum + run.files, 0)) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <span className="font-body-sm text-[11px] text-on-surface-variant">{t(row.label)}</span>
                  <span className="truncate font-code text-[10px] text-on-surface">{row.value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Link
            href="/dashboard/generateur"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 cursor-pointer"
          >
            <Sparkles size={15} />
            {t("Lancer une génération")}
          </Link>
        </div>
      </div>
    </div>
  );
}
