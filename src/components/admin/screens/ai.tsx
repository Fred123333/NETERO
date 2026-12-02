"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BrainCircuit,
  Copy,
  Cpu,
  Download,
  Gauge,
  HardDrive,
  RefreshCw,
  SearchCode,
  Settings2,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { getAiData } from "@/lib/data/platform";
import type { AiConsumer, AiModel } from "@/lib/data/admin";
import { saveAiModelEnabled } from "@/app/admin/actions";
import { AdminKpiIcon } from "@/components/admin/icons";
import {
  AdminBadge,
  AdminButton,
  AdminKpiCard,
  AdminModal,
  AdminPageHeader,
  AdminPanel,
  AdminPanelHeader,
  AdminProgress,
  AdminTableShell,
  AdminTd,
  AdminTh,
} from "@/components/admin/ui";
import { downloadCsv } from "@/lib/export";

type AiData = Awaited<ReturnType<typeof getAiData>>;

function ModelToggle({ model }: { model: AiModel }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={model.enabled}
      aria-label={`Activer ${model.name}`}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await saveAiModelEnabled(model.id, !model.enabled);
          if (result.ok) {
            toast.success(result.message);
            router.refresh();
          } else {
            toast.error(result.message);
          }
        })
      }
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60 ${model.enabled ? "bg-emerald-500" : "bg-outline-variant/50"}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${model.enabled ? "left-[17px]" : "left-0.5"}`} />
    </button>
  );
}

export function AdminAiScreen({ data }: { data: AiData }) {
  const router = useRouter();
  const [inspect, setInspect] = useState<AiConsumer | null>(null);

  const models = data.models;
  const consumers = data.consumers;
  const mix = data.mix;
  const enabledCount = models.filter((model) => model.enabled).length;
  const kpiValue = (label: string) => data.kpis.find((kpi) => kpi.label === label)?.value ?? "—";
  const totalJobs = mix.reduce((sum, point) => sum + point.jobs, 0);

  const secondaryMetrics = [
    { label: "Générations enregistrées", value: kpiValue("Générations"), hint: "total", icon: HardDrive },
    { label: "Crédits consommés", value: kpiValue("Crédits consommés"), hint: "cumulés", icon: Gauge },
    { label: "Modèles configurés", value: String(models.length), hint: `${enabledCount} actifs`, icon: SearchCode },
    { label: "Consommateurs", value: String(consumers.length), hint: "profils suivis", icon: Zap },
  ];

  function refreshData() {
    router.refresh();
    toast.success("Données du moteur IA actualisées");
  }

  function exportLogs() {
    downloadCsv("netero-logs-ia.csv", [
      ["Utilisateur", "Email", "Organisation", "Formule", "Projets", "Crédits", "Crédits/projet", "Taux de build", "Dernier pipeline"],
      ...consumers.map((row) => [row.user, row.email, row.org, row.plan, row.projects, row.credits, row.perProject, row.success, row.pipeline]),
    ]);
    toast.success("Logs exportés", { description: `${consumers.length} consommateurs • CSV.` });
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      <AdminPageHeader
        eyebrow="Engine core • Orchestrateur d'inférence"
        title="Gestion du moteur IA & Pipeline"
        badge={
          <AdminBadge tone={enabledCount > 0 ? "success" : "neutral"} dot>
            {enabledCount} modèle(s) actif(s) / {models.length}
          </AdminBadge>
        }
        description="Supervision des modèles configurés, de l'activité de génération et de la consommation de crédits enregistrée dans la base de données."
        actions={
          <>
            <AdminButton onClick={refreshData}>
              <RefreshCw size={13} /> Actualiser les données
            </AdminButton>
            <AdminButton
              variant="primary"
              onClick={() => document.getElementById("models-mix")?.scrollIntoView({ behavior: "smooth", block: "center" })}
            >
              <Settings2 size={13} /> Voir la répartition des modèles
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
            accent={kpi.icon === "sparkles"}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {secondaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="flex items-center gap-2.5 rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant"><Icon size={14} /></span>
              <div className="min-w-0">
                <p className="truncate text-[9px] uppercase tracking-wide text-on-surface-variant">{metric.label}</p>
                <p className="text-[12px] font-semibold text-on-surface">{metric.value} <span className="text-[9px] font-normal text-on-surface-variant">{metric.hint}</span></p>
              </div>
            </div>
          );
        })}
      </div>

      <AdminPanel>
        <AdminPanelHeader
          title="Configuration des moteurs d'inférence"
          description="Modèles et routines de bascule enregistrés dans la base de données."
          icon={<BrainCircuit size={15} />}
          action={<AdminBadge tone={enabledCount > 0 ? "success" : "neutral"}>{models.length} modèles</AdminBadge>}
        />
        <AdminTableShell>
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr>
                <AdminTh>Modèle primaire</AdminTh>
                <AdminTh>Runner de scaffolding</AdminTh>
                <AdminTh>Coût / 1M tokens</AdminTh>
                <AdminTh>Statut worker</AdminTh>
                <AdminTh>Fallback de secours</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {models.map((model) => (
                <tr key={model.id} className="border-t border-outline-variant/25">
                  <AdminTd>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant"><Cpu size={14} /></span>
                      <span>
                        <span className="block font-semibold text-on-surface">{model.name}</span>
                        <span className="block font-mono text-[9px] text-on-surface-variant">{model.runtime}</span>
                      </span>
                    </div>
                  </AdminTd>
                  <AdminTd className="text-on-surface-variant">{model.engine}</AdminTd>
                  <AdminTd>
                    <span className="block text-on-surface">{model.inputCost}</span>
                    <span className="block text-[10px] text-on-surface-variant">{model.outputCost}</span>
                  </AdminTd>
                  <AdminTd>
                    <div className="flex items-center gap-2">
                      <AdminBadge tone={model.status === "En ligne" ? "success" : model.status === "Dégradé" ? "warning" : "danger"} dot>{model.status}</AdminBadge>
                      <span className="text-[10px] text-on-surface-variant">{model.uptime}</span>
                    </div>
                  </AdminTd>
                  <AdminTd className="text-on-surface-variant">{model.fallback}</AdminTd>
                  <AdminTd>
                    <div className="flex items-center justify-end gap-2">
                      <ModelToggle model={model} />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(model.id);
                          toast.success("Identifiant copié");
                        }}
                        aria-label={`Copier l'identifiant de ${model.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </AdminTd>
                </tr>
              ))}
              {models.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <Cpu size={22} className="mx-auto mb-2 text-on-surface-variant" />
                    <p className="text-[12px] font-medium text-on-surface">Aucun modèle configuré</p>
                    <p className="mt-1 text-[11px] text-on-surface-variant">Les modèles enregistrés apparaîtront ici.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableShell>
      </AdminPanel>

      <AdminPanel id="models-mix">
        <AdminPanelHeader
          title="Répartition des exécutions par modèle"
          description="Volumes calculés à partir des générations enregistrées."
          icon={<Timer size={15} />}
          action={<AdminBadge tone="neutral">{totalJobs} exécutions</AdminBadge>}
        />
        <div className="space-y-2.5 px-4 pb-4">
          {mix.length === 0 ? (
            <p className="rounded-lg border border-outline-variant/30 px-3 py-6 text-center text-[11px] text-on-surface-variant">
              Aucune exécution enregistrée pour le moment.
            </p>
          ) : (
            mix.map((point) => {
              const percent = totalJobs ? Math.round((point.jobs / totalJobs) * 100) : 0;
              return (
                <div key={point.name} className="rounded-lg border border-outline-variant/30 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate font-mono text-[11px] text-on-surface">{point.name}</span>
                    <span className="shrink-0 text-[10px] font-semibold text-on-surface-variant">{point.jobs} • {percent} %</span>
                  </div>
                  <div className="mt-2"><AdminProgress value={percent} /></div>
                </div>
              );
            })
          )}
        </div>
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader
          title="Top consommateurs de puissance de calcul"
          description="Activité des profils disposant de générations enregistrées."
          icon={<Zap size={15} />}
          action={<AdminButton size="sm" onClick={exportLogs}><Download size={12} /> Exporter logs CSV</AdminButton>}
        />
        <AdminTableShell>
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr>
                <AdminTh>Utilisateur / organisation</AdminTh>
                <AdminTh>Projets générés</AdminTh>
                <AdminTh>Crédits utilisés</AdminTh>
                <AdminTh>Taux de build réussi</AdminTh>
                <AdminTh>Dernier pipeline</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {consumers.map((row) => {
                const successValue = Number.parseFloat(row.success);
                const percent = Number.isFinite(successValue) ? successValue : 0;
                return (
                  <tr key={row.email} className="border-t border-outline-variant/25 hover:bg-surface-container-lowest">
                    <AdminTd>
                      <span className="block font-medium text-on-surface">{row.user}</span>
                      <span className="block text-[10px] text-on-surface-variant">{row.email}</span>
                      <span className="mt-0.5 block text-[9px] text-on-surface-variant">{row.org} • {row.plan}</span>
                    </AdminTd>
                    <AdminTd className="font-semibold">{row.projects}</AdminTd>
                    <AdminTd>
                      <span className="block">{row.credits}</span>
                      <span className="block text-[10px] text-on-surface-variant">{row.perProject} / projet</span>
                    </AdminTd>
                    <AdminTd>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-semibold ${percent >= 99 ? "text-emerald-400" : "text-amber-300"}`}>{row.success}</span>
                        <div className="w-16"><AdminProgress value={percent} tone={percent >= 99 ? "emerald" : "white"} /></div>
                      </div>
                    </AdminTd>
                    <AdminTd>
                      <span className="block font-mono text-[10px] text-on-surface">{row.pipeline}</span>
                      <span className="block text-[9px] text-on-surface-variant">{row.last}</span>
                    </AdminTd>
                    <AdminTd>
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => setInspect(row)} className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300">Inspecter</button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(row.email);
                            toast.success("Email copié");
                          }}
                          className="text-[10px] font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Copier l’email
                        </button>
                      </div>
                    </AdminTd>
                  </tr>
                );
              })}
              {consumers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <Sparkles size={22} className="mx-auto mb-2 text-on-surface-variant" />
                    <p className="text-[12px] font-medium text-on-surface">Aucun consommateur enregistré</p>
                    <p className="mt-1 text-[11px] text-on-surface-variant">Les profils actifs apparaîtront ici.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableShell>
      </AdminPanel>

      <AdminModal
        open={Boolean(inspect)}
        onClose={() => setInspect(null)}
        title={inspect ? `Diagnostic — ${inspect.user}` : "Diagnostic"}
        description={inspect ? `${inspect.org} • ${inspect.plan}` : undefined}
        footer={
          <>
            <AdminButton onClick={() => setInspect(null)}>Fermer</AdminButton>
            <AdminButton
              variant="primary"
              onClick={() => {
                if (!inspect) return;
                navigator.clipboard?.writeText(inspect.email);
                toast.success("Email copié");
                setInspect(null);
              }}
            >
              <Copy size={13} /> Copier l’email
            </AdminButton>
          </>
        }
      >
        {inspect && (
          <div className="space-y-2 text-[11px]">
            {[
              ["Email", inspect.email],
              ["Projets générés", inspect.projects],
              ["Crédits utilisés", `${inspect.credits} (${inspect.perProject})`],
              ["Taux de build réussi", inspect.success],
              ["Dernier pipeline", inspect.pipeline],
              ["Dernière activité", inspect.last],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 border-b border-outline-variant/25 py-1.5 last:border-0">
                <span className="text-on-surface-variant">{label}</span>
                <span className="font-medium text-on-surface">{value}</span>
              </div>
            ))}
          </div>
        )}
      </AdminModal>
    </div>
  );
}
