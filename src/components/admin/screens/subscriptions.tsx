"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Hash,
  KeyRound,
  Mail,
  MonitorSmartphone,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { getSubscriptionsData } from "@/lib/data/platform";
import type { LicenseInspection, LicenseRow } from "@/lib/data/admin";
import type { AdminActionState } from "@/app/admin/actions";
import { createManualSubscription, updateSubscriptionStatus } from "@/app/admin/actions";
import { AdminKpiIcon } from "@/components/admin/icons";
import {
  AdminBadge,
  AdminButton,
  AdminInput,
  AdminKpiCard,
  AdminModal,
  AdminPageHeader,
  AdminPanel,
  AdminSelect,
  AdminTableShell,
  AdminTd,
  AdminTh,
  AdminTabs,
  FieldLabel,
} from "@/components/admin/ui";
import { downloadCsv } from "@/lib/export";

type SubscriptionsData = Awaited<ReturnType<typeof getSubscriptionsData>>;
type StatusTab = "Tous" | LicenseRow["status"];

const initialState: AdminActionState = { ok: false, message: "" };

function statusTone(status: LicenseRow["status"]) {
  if (status === "Actif") return "success" as const;
  if (status === "Expiré") return "warning" as const;
  return "danger" as const;
}

export function AdminSubscriptionsScreen({ data }: { data: SubscriptionsData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [createKey, setCreateKey] = useState(0);
  const [status, setStatus] = useState<StatusTab>("Tous");
  const [query, setQuery] = useState("");
  const [formula, setFormula] = useState("Toutes");
  const [period, setPeriod] = useState("Toutes les périodes");
  const [selectedId, setSelectedId] = useState<string | null>(data.rows[0]?.id ?? null);
  const [showInspection, setShowInspection] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [policiesOpen, setPoliciesOpen] = useState(false);

  const rows = data.rows;
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0] ?? null;

  const counts = useMemo(
    () => ({
      all: rows.length,
      active: rows.filter((row) => row.status === "Actif").length,
      expired: rows.filter((row) => row.status === "Expiré").length,
      cancelled: rows.filter((row) => row.status === "Annulé").length,
    }),
    [rows]
  );

  const plans = useMemo(() => {
    const values = Array.from(new Set(rows.map((row) => row.plan))).filter(Boolean);
    return values.length ? values : ["Pro All-Access", "Pro Solo", "Entreprise Multi-sièges"];
  }, [rows]);

  const pricing = useMemo(
    () =>
      Array.from(
        rows.reduce((map, row) => {
          if (!map.has(row.plan)) map.set(row.plan, { price: row.amount, seats: row.seats });
          return map;
        }, new Map<string, { price: string; seats: string }>())
      ).map(([plan, value]) => ({ plan, price: value.price, detail: value.seats })),
    [rows]
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesStatus = status === "Tous" || row.status === status;
      const matchesFormula = formula === "Toutes" || row.plan === formula;
      const matchesQuery =
        !normalized ||
        [row.client, row.email, row.license, row.plan].some((value) =>
          value.toLowerCase().includes(normalized)
        );
      return matchesStatus && matchesFormula && matchesQuery;
    });
  }, [rows, status, formula, query]);

  const inspection: LicenseInspection = useMemo(() => {
    if (!selected || (rows[0] && selected.id === rows[0].id)) return data.inspection;
    return {
      holder: selected.client,
      email: selected.email,
      verified: "Titulaire enregistré",
      stripe: "Paiement enregistré",
      activationKey: selected.license,
      hash: `ID : ${selected.id.slice(0, 8)}`,
      machines: selected.seats,
      gateway: data.inspection.gateway || "Base de données NETERO",
      heartbeat: selected.end,
      aiGeneration: selected.status === "Actif" ? "Active" : "Suspendue",
      cli: [],
    };
  }, [selected, rows, data.inspection]);

  async function createLicense(formData: FormData) {
    setCreating(true);
    setError("");
    const result = await createManualSubscription(initialState, formData);
    setCreating(false);
    if (!result.ok) {
      setError(result.message);
      toast.error(result.message);
      return;
    }
    setCreateOpen(false);
    setCreateKey((value) => value + 1);
    toast.success(result.message);
    router.refresh();
  }

  function refreshData() {
    startTransition(() => {
      router.refresh();
      toast.success("Licences actualisées");
    });
  }

  function revokeAccess() {
    if (!selected) return;
    startTransition(async () => {
      const result = await updateSubscriptionStatus(selected.id, "Annulé");
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function copy(value: string, message: string) {
    navigator.clipboard?.writeText(value);
    toast.success(message);
  }

  function exportRows() {
    downloadCsv("netero-abonnements.csv", [
      ["Client", "Email", "Formule", "Sièges", "Licence", "Début", "Échéance", "Montant", "Statut"],
      ...filtered.map((row) => [row.client, row.email, row.plan, row.seats, row.license, row.start, row.end, row.amount, row.status]),
    ]);
    toast.success("Export généré", { description: `${filtered.length} abonnement(s) exporté(s).` });
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      <AdminPageHeader
        eyebrow="Console système › Billing core › Env : production-FR"
        title="Gestion des abonnements & Licences"
        description="Supervision des formules et licences enregistrées, avec consultation des titulaires et de l'état des accès."
        actions={
          <>
            <AdminButton onClick={() => setPoliciesOpen(true)}>
              <Settings2 size={13} /> Politiques tarifaires
            </AdminButton>
            <AdminButton variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus size={13} /> Créer une licence manuelle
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
          />
        ))}
      </div>

      <AdminPanel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/30 px-4 py-3">
          <AdminTabs
            tabs={[
              { value: "Tous" as StatusTab, label: `Tous (${counts.all})` },
              { value: "Actif" as StatusTab, label: `Actifs (${counts.active})` },
              { value: "Expiré" as StatusTab, label: `Expirés (${counts.expired})` },
              { value: "Annulé" as StatusTab, label: `Annulés (${counts.cancelled})` },
            ]}
            value={status}
            onChange={setStatus}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshData}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/15 disabled:opacity-60"
            >
              <RefreshCw size={11} className={isPending ? "animate-spin" : undefined} />
              {isPending ? "Sync…" : "Actualiser"}
            </button>
            <AdminButton size="sm" onClick={exportRows}>Exporter</AdminButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/30 px-4 py-2.5">
          <div className="relative min-w-[240px] flex-1">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <AdminInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filtrer par nom, email ou clé de licence…"
              className="h-8 pl-7 text-[11px]"
            />
          </div>
          <AdminSelect value={period} onChange={(event) => setPeriod(event.target.value)}>
            {["Toutes les périodes", "Ce mois", "Ce trimestre", "Cette année"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </AdminSelect>
          <AdminSelect value={formula} onChange={(event) => setFormula(event.target.value)}>
            {["Toutes", ...plans].map((item) => (
              <option key={item} value={item}>{item === "Toutes" ? "Toutes formules confondues" : item}</option>
            ))}
          </AdminSelect>
          <AdminButton size="sm" variant={showInspection ? "primary" : "secondary"} onClick={() => setShowInspection((value) => !value)}>
            <ShieldCheck size={12} /> Inspection licence
          </AdminButton>
        </div>

        <div className={`grid ${showInspection ? "xl:grid-cols-[minmax(0,1fr)_300px]" : "grid-cols-1"}`}>
          <div className="min-w-0">
            <AdminTableShell>
              <table className="w-full min-w-[760px] border-collapse">
                <thead>
                  <tr>
                    <AdminTh>Client</AdminTh>
                    <AdminTh>Formule</AdminTh>
                    <AdminTh>Licence</AdminTh>
                    <AdminTh>Début</AdminTh>
                    <AdminTh>Échéance</AdminTh>
                    <AdminTh>Statut</AdminTh>
                    <AdminTh className="text-right">Montant</AdminTh>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => {
                        setSelectedId(row.id);
                        setShowInspection(true);
                      }}
                      className={`cursor-pointer border-t border-outline-variant/25 transition-colors hover:bg-surface-container-low ${
                        selected?.id === row.id ? "bg-surface-container-low" : ""
                      }`}
                    >
                      <AdminTd>
                        <span className="block font-medium text-on-surface">{row.client}</span>
                        <span className="block text-[10px] text-on-surface-variant">{row.email}</span>
                      </AdminTd>
                      <AdminTd>
                        <span className="block text-on-surface">{row.plan}</span>
                        <span className="block text-[10px] text-on-surface-variant">{row.seats}</span>
                      </AdminTd>
                      <AdminTd>
                        <span className="block font-mono text-[10px] text-emerald-300">{row.license}</span>
                        <span className="block font-mono text-[10px] text-on-surface-variant">{row.id.slice(0, 8)}</span>
                      </AdminTd>
                      <AdminTd className="whitespace-nowrap text-on-surface-variant">{row.start}</AdminTd>
                      <AdminTd className="whitespace-nowrap text-on-surface-variant">{row.end}</AdminTd>
                      <AdminTd><AdminBadge tone={statusTone(row.status)} dot>{row.status}</AdminBadge></AdminTd>
                      <AdminTd className="text-right font-semibold">{row.amount}</AdminTd>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <Ticket size={22} className="mx-auto mb-2 text-on-surface-variant" />
                        <p className="text-[12px] font-medium text-on-surface">Aucune licence trouvée</p>
                        <p className="mt-1 text-[11px] text-on-surface-variant">Modifiez les filtres ou créez une licence manuelle.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </AdminTableShell>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/30 px-4 py-2.5">
              <p className="text-[10px] text-on-surface-variant">
                Affichage de {filtered.length} licence(s) sur {rows.length} • {period}
              </p>
              <div className="flex items-center gap-1">
                <AdminButton size="sm" variant="ghost" disabled><ChevronLeft size={13} /> Précédent</AdminButton>
                <span className="px-2 text-[10px] font-semibold text-on-surface">{rows.length ? 1 : 0} / {rows.length ? 1 : 0}</span>
                <AdminButton size="sm" variant="ghost" disabled>Suivant <ChevronRight size={13} /></AdminButton>
              </div>
            </div>
          </div>

          {showInspection && selected && (
            <aside className="border-t border-outline-variant/30 bg-surface-container-low/60 p-3.5 xl:border-l xl:border-t-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-on-surface-variant">Inspection licence</p>
                  <p className="mt-0.5 font-mono text-[11px] font-semibold text-emerald-300">ID #{selected.license.slice(-4)}</p>
                </div>
                <button type="button" onClick={() => setShowInspection(false)} aria-label="Fermer l'inspection" className="text-on-surface-variant hover:text-on-surface">
                  <X size={14} />
                </button>
              </div>

              <div className="mt-3 rounded-lg border border-outline-variant/30 bg-surface-container p-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-[10px] font-bold text-emerald-300">
                    {inspection.holder.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-on-surface">{inspection.holder}</p>
                    <p className="truncate text-[9px] text-on-surface-variant">{inspection.email}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <AdminBadge tone="success"><CheckCircle2 size={9} /> {inspection.verified}</AdminBadge>
                  <AdminBadge tone="info">{inspection.stripe}</AdminBadge>
                </div>
              </div>

              <div className="mt-2.5 space-y-2 text-[10px]">
                <div className="rounded-lg border border-outline-variant/30 p-2.5">
                  <p className="flex items-center gap-1 text-[9px] uppercase tracking-wide text-on-surface-variant"><KeyRound size={10} /> Clé d’activation</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[10px] text-on-surface">{inspection.activationKey}</span>
                    <button type="button" onClick={() => copy(inspection.activationKey, "Clé copiée")} className="text-on-surface-variant hover:text-on-surface"><Copy size={11} /></button>
                  </div>
                  <p className="mt-1 flex items-center gap-1 font-mono text-[9px] text-on-surface-variant"><Hash size={9} /> {inspection.hash}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-outline-variant/30 p-2.5">
                    <p className="flex items-center gap-1 text-[9px] uppercase tracking-wide text-on-surface-variant"><MonitorSmartphone size={10} /> Sièges</p>
                    <p className="mt-1 font-semibold text-on-surface">{inspection.machines}</p>
                  </div>
                  <div className="rounded-lg border border-outline-variant/30 p-2.5">
                    <p className="flex items-center gap-1 text-[9px] uppercase tracking-wide text-on-surface-variant"><Radio size={10} /> Échéance</p>
                    <p className="mt-1 font-semibold text-on-surface">{inspection.heartbeat}</p>
                  </div>
                  <div className="rounded-lg border border-outline-variant/30 p-2.5">
                    <p className="text-[9px] uppercase tracking-wide text-on-surface-variant">Source</p>
                    <p className="mt-1 font-semibold text-on-surface">{inspection.gateway}</p>
                  </div>
                  <div className="rounded-lg border border-outline-variant/30 p-2.5">
                    <p className="text-[9px] uppercase tracking-wide text-on-surface-variant">Génération IA</p>
                    <p className="mt-1 font-semibold text-emerald-300">{inspection.aiGeneration}</p>
                  </div>
                </div>

                <div className="rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-2.5">
                  <p className="mb-1.5 text-[9px] uppercase tracking-wide text-on-surface-variant">Requêtes CLI enregistrées</p>
                  {inspection.cli.length === 0 ? (
                    <p className="py-1 text-[10px] text-on-surface-variant">Aucune requête CLI enregistrée.</p>
                  ) : (
                    inspection.cli.map((entry) => (
                      <div key={entry.command} className="flex items-center justify-between gap-2 border-t border-outline-variant/25 py-1 font-mono text-[9px]">
                        <span className="truncate text-on-surface">{entry.command}</span>
                        <span className="shrink-0 text-emerald-300">{entry.result}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  <AdminButton size="sm" className="w-full" onClick={refreshData} disabled={isPending}>
                    <RefreshCw size={11} /> Actualiser la licence
                  </AdminButton>
                  <AdminButton size="sm" className="w-full" onClick={() => copy(inspection.email, "Email copié")}>
                    <Mail size={11} /> Copier l’email du titulaire
                  </AdminButton>
                  <AdminButton
                    size="sm"
                    variant="danger"
                    className="w-full"
                    onClick={revokeAccess}
                    disabled={isPending || selected.status === "Annulé"}
                  >
                    <Ban size={11} /> Révoquer l’accès
                  </AdminButton>
                </div>
              </div>
            </aside>
          )}
        </div>
      </AdminPanel>

      <AdminModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Créer une licence manuelle"
        description="La licence est enregistrée dans la base de données et apparaît immédiatement dans le catalogue."
        footer={
          <>
            <AdminButton onClick={() => setCreateOpen(false)}>Annuler</AdminButton>
            <AdminButton type="submit" form="create-license-form" variant="primary" disabled={creating}>
              <KeyRound size={13} /> {creating ? "Création…" : "Générer la licence"}
            </AdminButton>
          </>
        }
      >
        <form key={createKey} id="create-license-form" action={createLicense} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Titulaire</FieldLabel>
              <AdminInput name="client" required placeholder="Nom du client" />
            </label>
            <label className="block space-y-1">
              <FieldLabel>Email</FieldLabel>
              <AdminInput name="email" required type="email" placeholder="client@entreprise.com" />
            </label>
          </div>
          <label className="block space-y-1">
            <FieldLabel>Formule</FieldLabel>
            <AdminSelect className="h-9 w-full" name="plan" defaultValue={plans[0]}>
              {plans.map((item) => <option key={item} value={item}>{item}</option>)}
            </AdminSelect>
          </label>
          <label className="block space-y-1">
            <FieldLabel>Sièges</FieldLabel>
            <AdminSelect className="h-9 w-full" name="seats" defaultValue="1 siège">
              {["1 siège", "3 sièges", "10 sièges"].map((item) => <option key={item} value={item}>{item}</option>)}
            </AdminSelect>
          </label>
          <label className="block space-y-1">
            <FieldLabel>Montant facturé (FCFA)</FieldLabel>
            <AdminInput name="amount" required inputMode="numeric" placeholder="0" />
          </label>
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              {error}
            </p>
          )}
          <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-2.5 text-[10px] text-on-surface-variant">
            <ShieldCheck size={11} className="mr-1 inline text-emerald-400" />
            La clé de licence est générée par l’action serveur et persistée dans la base de données.
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={policiesOpen}
        onClose={() => setPoliciesOpen(false)}
        title="Politiques tarifaires"
        description="Formules et montants enregistrés pour les licences existantes."
        footer={<AdminButton variant="primary" onClick={() => setPoliciesOpen(false)}>Fermer</AdminButton>}
      >
        <div className="space-y-2">
          {pricing.length === 0 ? (
            <p className="rounded-lg border border-outline-variant/30 px-3 py-4 text-center text-[11px] text-on-surface-variant">
              Aucune formule enregistrée.
            </p>
          ) : (
            pricing.map((item) => (
              <div key={item.plan} className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant/30 px-3 py-2">
                <div>
                  <p className="text-[11px] font-medium text-on-surface">{item.plan}</p>
                  <p className="text-[10px] text-on-surface-variant">{item.detail}</p>
                </div>
                <span className="text-[12px] font-semibold text-emerald-300">{item.price}</span>
              </div>
            ))
          )}
        </div>
      </AdminModal>
    </div>
  );
}
