import type { Metadata } from "next";
import { connection } from "next/server";
import {
  Activity,
  CheckCircle2,
  Clock,
  Download,
  History,
  Loader2,
  Search,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { EmptyHint, PageHeader, Panel, PanelHeader, StatTile, StatusPill, type Tone } from "@/components/dashboard/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth";
import { getUserRuns, type UserRun } from "@/lib/data/platform";
import { formatDateTime } from "@/lib/format";
import { createTranslator, type Translator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Historique des générations — NETERO",
};

export const instant = false;

type FilterValue = "all" | "success" | "running" | "failed" | "other";

function toneOf(status: string): Tone {
  const value = status.toLowerCase();
  if (/(termin|succ|réuss|reuss|done|complete)/.test(value)) return "success";
  if (/(cours|running|pending|attente|encours)/.test(value)) return "warning";
  if (/(échec|echec|fail|error|erreur|annul)/.test(value)) return "danger";
  return "neutral";
}

function filterOf(status: string): Exclude<FilterValue, "all"> {
  return toneOf(status) as Exclude<FilterValue, "all">;
}

function RunRow({ run, t }: { run: UserRun; t: Translator }) {
  return (
    <div className="px-5 py-4 transition-colors hover:bg-surface-container-high">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label-md text-[13px] font-bold text-on-surface">
              {run.prompt || t("Génération sans description")}
            </span>
            <StatusPill tone={toneOf(run.status)}>{t(run.status)}</StatusPill>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded border border-outline-variant/30 bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant">
              {run.model}
            </span>
            <span className="rounded border border-outline-variant/30 bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant">
              {run.id.slice(0, 8)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-1 font-body-sm text-[11px] text-on-surface-variant lg:w-72 lg:grid-cols-2">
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
          {run.files > 0 && (
            <a
              href={`/api/ai/runs/${run.id}/download`}
              className="col-span-2 mt-1 inline-flex items-center gap-1 font-medium text-primary-text hover:underline"
            >
              <Download size={11} />
              Télécharger le ZIP
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function HistoriquePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  await connection();
  const user = await requireUser();
  const t = createTranslator(await getLang());
  const [runs, params] = await Promise.all([getUserRuns(user.id), searchParams]);
  const query = (typeof params.q === "string" ? params.q : "").trim();
  const matchingRuns = query
    ? runs.filter((run) =>
        `${run.prompt} ${run.model} ${run.status}`.toLowerCase().includes(query.toLowerCase())
      )
    : runs;

  const counts = {
    all: matchingRuns.length,
    success: matchingRuns.filter((run) => filterOf(run.status) === "success").length,
    running: matchingRuns.filter((run) => filterOf(run.status) === "running").length,
    failed: matchingRuns.filter((run) => filterOf(run.status) === "failed").length,
    other: matchingRuns.filter((run) => filterOf(run.status) === "other").length,
  };

  const filters: { value: FilterValue; label: string }[] = [
    { value: "all", label: t("Tous") },
    { value: "success", label: t("Succès") },
    { value: "running", label: t("En cours") },
    { value: "failed", label: t("Échoué") },
    ...(counts.other > 0 ? [{ value: "other" as const, label: t("Autres") }] : []),
  ];

  const filesTotal = runs.reduce((sum, run) => sum + run.files, 0);
  const successTotal = runs.filter((run) => filterOf(run.status) === "success").length;
  const successRate = runs.length ? `${Math.round((successTotal / runs.length) * 100)} %` : "—";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow={t("Logs / Historique des générations IA")}
        title={t("Historique des générations")}
        description={t("Consultez les exécutions enregistrées sur votre compte : prompts, modèles, durée, fichiers générés et consommation de crédits.")}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile
          label={t("Générations totales")}
          value={String(runs.length)}
          hint={t("dans votre compte")}
          icon={<History size={16} />}
        />
        <StatTile
          label={t("Taux de réussite")}
          value={successRate}
          hint={t("{count} réussites", { count: successTotal })}
          icon={<CheckCircle2 size={16} />}
          accent
        />
        <StatTile
          label={t("Fichiers générés")}
          value={String(filesTotal)}
          hint={t("toutes exécutions confondues")}
          icon={<Terminal size={16} />}
        />
        <StatTile
          label={t("Exécutions en cours")}
          value={String(runs.filter((run) => filterOf(run.status) === "running").length)}
          hint={t("statut en cours")}
          icon={<Loader2 size={16} />}
        />
      </div>

      <Tabs defaultValue="all">
        <Panel className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <TabsList variant="line" className="h-auto gap-1 bg-transparent p-0">
              {filters.map((filter) => (
                <TabsTrigger
                  key={filter.value}
                  value={filter.value}
                  className="h-8 rounded-full border border-outline-variant/30 bg-surface-container-lowest px-3 font-label-sm text-[11px] font-medium text-on-surface-variant data-[active]:border-[#FFD700]/40 data-[active]:bg-[#FFD700]/10 data-[active]:text-primary-text"
                >
                  {filter.label} ({counts[filter.value]})
                </TabsTrigger>
              ))}
            </TabsList>
            <form method="get" className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-52">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                />
                <input
                  type="search"
                  name="q"
                  defaultValue={query}
                  placeholder={t("Rechercher une exécution...")}
                  className="w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-[#FFD700]/50 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-body-sm text-[12px] text-on-surface-variant transition-colors hover:bg-surface-container-high cursor-pointer"
              >
                {t("Rechercher")}
              </button>
            </form>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title={t("Exécutions récentes")}
            description={t("Chaque ligne correspond à une génération enregistrée pour votre compte.")}
            icon={<Activity size={18} />}
            action={
              runs.length > 0 ? (
                <StatusPill tone="success">{t("{count} exécutions", { count: runs.length })}</StatusPill>
              ) : undefined
            }
          />
          {filters.map((filter) => {
            const filtered = matchingRuns.filter((run) =>
              filter.value === "all" ? true : filterOf(run.status) === filter.value
            );
            return (
              <TabsContent key={filter.value} value={filter.value} className="outline-none">
                {filtered.length === 0 ? (
                  <EmptyHint>
                    {query
                      ? t("Aucune exécution ne correspond à votre recherche.")
                      : t("Aucune exécution dans cette catégorie pour le moment.")}
                  </EmptyHint>
                ) : (
                  <div className="divide-y divide-outline-variant/15">
                    {filtered.map((run) => (
                      <RunRow key={run.id} run={run} t={t} />
                    ))}
                  </div>
                )}
              </TabsContent>
            );
          })}
          <div className="border-t border-outline-variant/15 px-5 py-3">
            <p className="font-body-sm text-[11px] text-on-surface-variant">
              {t("exécution(s) affichée(s) sur {total} enregistrée(s)", {
                shown: matchingRuns.length,
                total: runs.length,
              })}
            </p>
          </div>
        </Panel>
      </Tabs>

      <Panel className="border-outline-variant/25 bg-surface-container-lowest">
        <PanelHeader
          title={t("Dernière exécution")}
          description={t("Détails de la génération la plus récente.")}
          icon={<Sparkles size={18} />}
        />
        {runs[0] ? (
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Prompt", value: runs[0].prompt || "—" },
              { label: "Modèle", value: runs[0].model },
              { label: "Statut", value: runs[0].status },
              { label: "Date", value: formatDateTime(runs[0].createdAt) },
              { label: "Durée", value: `${runs[0].duration} s` },
              { label: "Crédits", value: String(runs[0].credits) },
              { label: "Fichiers", value: String(runs[0].files) },
              { label: "Référence", value: runs[0].id.slice(0, 8) },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-outline-variant/20 bg-surface-container p-3">
                <div className="font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                  {t(item.label)}
                </div>
                <div className="mt-1 break-words font-code text-[11px] text-on-surface">{item.value || "—"}</div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyHint>{t("Aucune exécution enregistrée pour le moment.")}</EmptyHint>
        )}
      </Panel>
    </div>
  );
}
