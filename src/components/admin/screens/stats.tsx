"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Download,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type { getStatsData } from "@/lib/data/platform";
import { AdminKpiIcon } from "@/components/admin/icons";
import {
  FormulaDonut,
  GeneratorMixChart,
  LegendDot,
  RevenueProjectionChart,
  UsersEvolutionChart,
} from "@/components/admin/charts";
import {
  AdminButton,
  AdminKpiCard,
  AdminModal,
  AdminPageHeader,
  AdminPanel,
  AdminPanelHeader,
  AdminSelect,
  FieldLabel,
} from "@/components/admin/ui";
import { downloadCsv, openPrintableReport } from "@/lib/export";

type StatsData = Awaited<ReturnType<typeof getStatsData>>;
type Period = "90j" | "180j" | "365j";

const periods: { value: Period; label: string; months: number }[] = [
  { value: "90j", label: "Derniers 90 jours", months: 3 },
  { value: "180j", label: "6 derniers mois", months: 6 },
  { value: "365j", label: "12 derniers mois", months: 12 },
];

export function AdminStatsScreen({ data }: { data: StatsData }) {
  const [period, setPeriod] = useState<Period>("365j");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportFormat, setReportFormat] = useState<"PDF" | "CSV">("PDF");
  const [reportType, setReportType] = useState("Activité plateforme");

  const periodConfig = periods.find((item) => item.value === period) ?? periods[2];
  const evolution = useMemo(
    () => data.usersEvolution.slice(-periodConfig.months),
    [data.usersEvolution, periodConfig.months]
  );
  const latestEvolution = evolution[evolution.length - 1] ?? { label: "—", cumules: 0, actifs: 0 };
  const projectionValues = data.revenueProjection.flatMap((item) => [item.reel ?? 0, item.projection ?? 0]).filter((value) => value > 0);
  const lastReal = [...data.revenueProjection].reverse().find((item) => typeof item.reel === "number")?.reel ?? 0;
  const lastProjection = [...data.revenueProjection].reverse().find((item) => typeof item.projection === "number")?.projection ?? 0;

  const reportSections = useMemo(
    () => [
      { heading: "Indicateurs clés", lines: data.kpis.map((kpi) => `${kpi.label} : ${kpi.value} (${kpi.hint ?? ""})`) },
      { heading: "Répartition des formules", lines: data.formulaDistribution.map((item) => `${item.name} : ${item.value.toLocaleString("fr-FR")} comptes (${item.percent})`) },
      { heading: "Synthèse", lines: data.summary.map((item) => `${item.label} : ${item.value}`) },
      {
        heading: "Évolution utilisateurs",
        lines: evolution.map((item) => `${item.label} : ${item.cumules} cumulés, ${item.actifs} actifs`),
      },
    ],
    [data, evolution]
  );

  function generateReport() {
    if (reportFormat === "PDF") {
      openPrintableReport(reportType, reportSections);
      toast.success("Rapport PDF généré", { description: "La fenêtre d'impression a été ouverte." });
    } else {
      downloadCsv(`netero-rapport-${reportType.toLowerCase().replace(/\s+/g, "-")}.csv`, [
        ["Section", "Indicateur", "Valeur"],
        ...reportSections.flatMap((section) =>
          section.lines.map((line) => {
            const [label, ...rest] = line.split(" : ");
            return [section.heading, label, rest.join(" : ")];
          })
        ),
      ]);
      toast.success("Rapport CSV généré", { description: "Le fichier a été téléchargé." });
    }
    setReportOpen(false);
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      <AdminPageHeader
        eyebrow="Telemetry // Reports ref: netero-analytics-v2"
        title="Statistiques globales & Rapports"
        description="Analytique de la plateforme, conversion commerciale et indicateurs de performance clés."
        actions={
          <>
            <AdminSelect value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="h-9">
              {periods.map((item) => (
                <option key={item.value} value={item.value}>Période : {item.label}</option>
              ))}
            </AdminSelect>
            <AdminButton variant="primary" onClick={() => setReportOpen(true)}>
              <FileText size={13} /> Générer un rapport PDF / CSV
            </AdminButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {data.kpis.map((kpi) => (
          <AdminKpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            hint={kpi.hint}
            trend={kpi.trend}
            icon={<AdminKpiIcon name={kpi.icon} />}
            accent={kpi.icon === "users"}
          />
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.55fr_1fr]">
        <AdminPanel>
          <AdminPanelHeader
            title="Évolution du nombre d'utilisateurs"
            description={`Inscriptions cumulées vs actifs (${periodConfig.label.toLowerCase()})`}
          />
          <div className="flex flex-wrap items-center gap-4 px-4 pb-1 sm:px-5">
            <LegendDot color="#FFFFFF" label="Cumulés" value={latestEvolution.cumules.toLocaleString("fr-FR")} />
            <LegendDot color="#10B981" label="Actifs" value={latestEvolution.actifs.toLocaleString("fr-FR")} />
            {data.kpis[1] && (
              <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-emerald-400"><ArrowUpRight size={11} /> {data.kpis[1].value}</span>
            )}
          </div>
          <div className="px-2 pb-3 sm:px-3">
            {evolution.length ? (
              <UsersEvolutionChart data={evolution} />
            ) : (
              <div className="flex h-[240px] items-center justify-center text-[11px] text-on-surface-variant">Aucune donnée disponible</div>
            )}
          </div>
        </AdminPanel>

        <AdminPanel>
          <AdminPanelHeader title="Répartition des formules" description="Répartition des comptes par plan" />
          {data.total > 0 ? (
            <>
              <FormulaDonut data={data.formulaDistribution} total={data.total.toLocaleString("fr-FR")} />
              <div className="space-y-1.5 px-4 pb-4">
                {data.formulaDistribution.map((item) => (
                  <div key={item.name} className="flex items-center gap-2 border-b border-outline-variant/25 py-1.5 last:border-0">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="flex-1 text-[10px] text-on-surface-variant">{item.name}</span>
                    <span className="text-[10px] font-semibold text-on-surface">{item.value.toLocaleString("fr-FR")}</span>
                    <span className="w-9 text-right text-[10px] text-on-surface-variant">{item.percent}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-[280px] items-center justify-center text-[11px] text-on-surface-variant">Aucune donnée disponible</div>
          )}
        </AdminPanel>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
        {data.summary.map((item) => (
          <div key={item.label} className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2.5">
            <p className="text-[9px] uppercase tracking-wide text-on-surface-variant">{item.label}</p>
            <p className="mt-1 text-[13px] font-semibold text-on-surface">{item.value}</p>
          </div>
        ))}
        {data.summary.length === 0 && (
          <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2.5 text-[11px] text-on-surface-variant">
            Aucune synthèse disponible
          </div>
        )}
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <AdminPanel>
          <AdminPanelHeader
            title="Évolution des revenus et du MRR"
            description="Transactions réelles et projection"
          />
          <div className="flex flex-wrap items-center gap-4 px-4 pb-1 sm:px-5">
            <LegendDot color="#FFFFFF" label="Réel" value={`${Math.round(lastReal).toLocaleString("fr-FR")} FCFA`} />
            <LegendDot color="#8E9192" label="Projection" value={`${Math.round(lastProjection).toLocaleString("fr-FR")} FCFA`} />
          </div>
          <div className="px-2 pb-3 sm:px-3">
            {projectionValues.length ? (
              <RevenueProjectionChart />
            ) : (
              <div className="flex h-[220px] items-center justify-center text-[11px] text-on-surface-variant">Aucune donnée disponible</div>
            )}
          </div>
        </AdminPanel>

        <AdminPanel>
          <AdminPanelHeader
            title="Boilerplates vs générateur IA"
            description="Répartition des exécutions par modèle"
            action={
              <div className="flex items-center gap-3">
                <LegendDot color="#FFFFFF" label="Inférences" />
                <LegendDot color="#444748" label="Clones" />
              </div>
            }
          />
          <div className="px-2 pb-1 sm:px-3">
            {data.generatorMix.length ? (
              <GeneratorMixChart data={data.generatorMix} />
            ) : (
              <div className="flex h-[220px] items-center justify-center text-[11px] text-on-surface-variant">Aucune donnée disponible</div>
            )}
          </div>
          <div className="space-y-1 px-4 pb-4">
            {data.generatorMix.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-3 border-b border-outline-variant/25 py-1 last:border-0">
                <span className="truncate text-[10px] text-on-surface-variant">{item.name}</span>
                <span className="shrink-0 text-[10px] text-on-surface">{item.jobs.toLocaleString("fr-FR")} jobs • {item.clones.toLocaleString("fr-FR")} clones</span>
              </div>
            ))}
            {data.generatorMix.length === 0 && (
              <p className="py-2 text-[10px] text-on-surface-variant">Aucun mix de génération disponible</p>
            )}
          </div>
        </AdminPanel>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {data.summary.map((item) => (
          <AdminPanel key={`ops-${item.label}`} className="p-3.5">
            <p className="text-[9px] uppercase tracking-wide text-on-surface-variant">{item.label}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[18px] font-bold text-on-surface">
              {item.value}
              <TrendingUp size={14} className="text-emerald-400" />
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-emerald-400"><CheckCircle2 size={10} /> Données réelles</p>
          </AdminPanel>
        ))}
        {data.summary.length === 0 && (
          <AdminPanel className="p-3.5">
            <p className="text-[9px] uppercase tracking-wide text-on-surface-variant">Indicateurs</p>
            <p className="mt-1 text-[13px] text-on-surface-variant">Aucune donnée disponible</p>
          </AdminPanel>
        )}
      </div>

      <AdminModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Générer un rapport"
        description="Choisissez le périmètre et le format d'export du rapport analytique."
        footer={
          <>
            <AdminButton onClick={() => setReportOpen(false)}>Annuler</AdminButton>
            <AdminButton variant="primary" onClick={generateReport}>
              <Download size={13} /> Générer le rapport
            </AdminButton>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <FieldLabel>Type de rapport</FieldLabel>
            <AdminSelect className="h-9 w-full" value={reportType} onChange={(event) => setReportType(event.target.value)}>
              {["Activité plateforme", "Audit financier", "Performance infrastructure", "Conformité"].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </AdminSelect>
          </label>
          <div className="space-y-1">
            <FieldLabel>Format</FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              {(["PDF", "CSV"] as const).map((format) => (
                <button
                  key={format}
                  type="button"
                  onClick={() => setReportFormat(format)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-medium transition-colors ${
                    reportFormat === format
                      ? "border-emerald-500/40 bg-emerald-500/10 text-on-surface"
                      : "border-outline-variant/35 text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  {format === "PDF" ? <FileText size={13} /> : <FileSpreadsheet size={13} />}
                  {format === "PDF" ? "Document PDF" : "Tableur CSV"}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-2.5 text-[10px] text-on-surface-variant">
            Le rapport inclut {periodConfig.label.toLowerCase()}, les KPI, la répartition des formules et la synthèse disponible.
          </div>
        </div>
      </AdminModal>
    </div>
  );
}
