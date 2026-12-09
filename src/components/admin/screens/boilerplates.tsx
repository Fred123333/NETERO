"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  CheckCircle2,
  Copy,
  Download,
  GitBranch,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Tags,
  Webhook,
} from "lucide-react";
import { toast } from "sonner";
import type { BoilerplateJob, getBoilerplatesData } from "@/lib/data/platform";
import type { AdminBoilerplate } from "@/lib/data/admin";
import type { AdminActionState } from "@/app/admin/actions";
import { deleteBoilerplate, publishBoilerplateJob, saveBoilerplate } from "@/app/admin/actions";
import { AdminKpiIcon } from "@/components/admin/icons";
import { ClonesBarChart } from "@/components/admin/charts";
import {
  AdminBadge,
  AdminButton,
  AdminInput,
  AdminKpiCard,
  AdminModal,
  AdminPageHeader,
  AdminPanel,
  AdminPanelHeader,
  AdminSelect,
  AdminTableShell,
  AdminTd,
  AdminTh,
  FieldLabel,
} from "@/components/admin/ui";
import { downloadCsv } from "@/lib/export";

type BoilerplatesData = Awaited<ReturnType<typeof getBoilerplatesData>>;

const initialState: AdminActionState = { ok: false, message: "" };
const forgeInitial: AdminActionState & { jobId?: string } = { ok: false, message: "" };
const statusOptions = ["Tous les statuts", "Publié", "Brouillon", "Dépublié"];

type ForgeEvent =
  | { type: "job"; jobId: string }
  | { type: "status"; status: string }
  | { type: "log"; message: string }
  | { type: "blueprint"; summary: string; files: string[] }
  | { type: "file"; path: string; index: number; total: number }
  | { type: "done"; jobId: string; artifactPath: string; fileCount: number }
  | { type: "error"; message: string };

const forgeStageLabels: Record<string, string> = {
  queued: "En file d'attente…",
  planning: "Analyse de la spécification et planification…",
  generating: "Génération des fichiers…",
  validating: "Validation des fichiers…",
  packaging: "Compression ZIP et stockage…",
  done: "Terminé",
  failed: "Échec",
};

function statusTone(status: AdminBoilerplate["status"]) {
  if (status === "Publié") return "success" as const;
  if (status === "Brouillon") return "warning" as const;
  return "neutral" as const;
}

function RowMenu({
  item,
  onEdit,
  onTogglePublish,
  onDelete,
  pending,
}: {
  item: AdminBoilerplate;
  onEdit: () => void;
  onTogglePublish: () => void;
  onDelete: () => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative flex justify-end">
      <button
        type="button"
        aria-label={`Actions ${item.title}`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
      >
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-lg border border-outline-variant/35 bg-surface-container-low py-1 shadow-xl">
          <button type="button" onClick={() => { onEdit(); setOpen(false); }} className="block w-full px-3 py-1.5 text-left text-[11px] text-on-surface hover:bg-surface-container-high">
            Modifier le modèle
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(item.repo);
              toast.success("Dépôt copié");
              setOpen(false);
            }}
            className="block w-full px-3 py-1.5 text-left text-[11px] text-on-surface hover:bg-surface-container-high"
          >
            Copier le dépôt
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => { onTogglePublish(); setOpen(false); }}
            className="block w-full px-3 py-1.5 text-left text-[11px] text-on-surface hover:bg-surface-container-high disabled:opacity-50"
          >
            {item.status === "Publié" ? "Dépublier" : "Publier"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => { onDelete(); setOpen(false); }}
            className="block w-full px-3 py-1.5 text-left text-[11px] text-red-300 hover:bg-red-500/10 disabled:opacity-50"
          >
            Supprimer
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminBoilerplatesScreen({ data, jobs }: { data: BoilerplatesData; jobs: BoilerplateJob[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tous");
  const [status, setStatus] = useState("Tous les statuts");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBoilerplate | null>(null);
  const [forgeOpen, setForgeOpen] = useState(false);
  const [forgeState, setForgeState] = useState<AdminActionState & { jobId?: string }>(forgeInitial);
  const [forgePending, startForge] = useTransition();
  const [forgeStage, setForgeStage] = useState("");
  const [forgeLogs, setForgeLogs] = useState<string[]>([]);

  const rows = data.rows;

  const categories = useMemo(
    () => ["Tous", ...Array.from(new Set(rows.map((item) => item.category)))],
    [rows]
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return rows.filter((item) => {
      const matchesQuery =
        !normalized ||
        [item.title, item.repo, item.category, item.stack.join(" ")].some((value) =>
          value.toLowerCase().includes(normalized)
        );
      const matchesCategory = category === "Tous" || item.category === category;
      const matchesStatus = status === "Tous les statuts" || item.status === status;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [rows, query, category, status]);

  const catalogStats = useMemo(
    () => ({
      total: rows.length,
      published: rows.filter((item) => item.status === "Publié").length,
      categories: Math.max(0, categories.length - 1),
      clones: rows.reduce((sum, item) => sum + (Number(item.clones.replace(/\D/g, "")) || 0), 0),
    }),
    [rows, categories]
  );

  async function saveEditor(formData: FormData) {
    setSaving(true);
    setError("");
    const result = await saveBoilerplate(initialState, formData);
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      toast.error(result.message);
      return;
    }
    setEditorOpen(false);
    setEditing(null);
    toast.success(result.message);
    router.refresh();
  }

  function refreshData() {
    startTransition(() => {
      router.refresh();
      toast.success("Catalogue actualisé");
    });
  }

  function openEditor(item: AdminBoilerplate | null) {
    setEditing(item);
    setEditorOpen(true);
  }

  function togglePublish(item: AdminBoilerplate) {
    const nextStatus: AdminBoilerplate["status"] = item.status === "Publié" ? "Dépublié" : "Publié";
    const formData = new FormData();
    formData.set("id", item.id);
    formData.set("title", item.title);
    formData.set("repo", item.repo);
    formData.set("category", item.category);
    formData.set("stack", item.stack.join(", "));
    formData.set("version", item.version);
    formData.set("tag", item.tag);
    formData.set("price", item.price.replace(/[^\d]/g, ""));
    formData.set("status", nextStatus);
    formData.set("thumbnail", item.thumbnail);
    startTransition(async () => {
      const result = await saveBoilerplate(initialState, formData);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function deleteItem(item: AdminBoilerplate) {
    if (!confirm(`Supprimer « ${item.title} » du catalogue ? Cette action est définitive.`)) return;
    startTransition(async () => {
      const result = await deleteBoilerplate(item.id);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function exportCatalog() {
    downloadCsv("netero-boilerplates.csv", [
      ["Identifiant", "Titre", "Dépôt", "Catégorie", "Stack", "Version", "Tag", "Prix", "Statut", "Clones"],
      ...filtered.map((item) => [item.id, item.title, item.repo, item.category, item.stack.join(", "), item.version, item.tag, item.price, item.status, item.clones]),
    ]);
    toast.success("Catalogue exporté", { description: `${filtered.length} modèle(s) exporté(s).` });
  }

  function handleForgeEvent(event: ForgeEvent): void {
    switch (event.type) {
      case "job":
        setForgeStage(forgeStageLabels.queued ?? "En file d'attente…");
        return;
      case "status":
        setForgeStage(forgeStageLabels[event.status] ?? event.status);
        return;
      case "log":
        setForgeLogs((prev) => [...prev.slice(-80), event.message]);
        return;
      case "blueprint":
        setForgeStage(`Plan prêt : ${event.files.length} fichier(s) prévus.`);
        return;
      case "file":
        setForgeStage(`Génération ${event.index}/${event.total} : ${event.path}`);
        return;
      case "done":
        setForgeStage(`Terminé — ${event.fileCount} fichier(s).`);
        return;
      case "error":
        throw new Error(event.message);
    }
  }

  function submitForge(formData: FormData) {
    const payload = {
      title: String(formData.get("title") ?? "").trim(),
      slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
      category: String(formData.get("category") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      targetAudience: String(formData.get("targetAudience") ?? "").trim(),
      features: String(formData.get("features") ?? "")
        .split(/\r?\n|,/)
        .map((value) => value.trim())
        .filter(Boolean),
      stack: String(formData.get("stack") ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    };

    setForgeLogs([]);
    setForgeStage("Envoi de la spécification…");
    setForgeState({ ok: false, message: "" });

    startForge(async () => {
      try {
        const response = await fetch("/api/admin/boilerplate-agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok || !response.body) {
          const data = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || `Erreur HTTP ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finalJobId: string | undefined;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split("\n\n");
          buffer = chunks.pop() ?? "";
          for (const chunk of chunks) {
            const line = chunk.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            let event: ForgeEvent;
            try {
              event = JSON.parse(data) as ForgeEvent;
            } catch {
              continue;
            }
            if (event.type === "done") finalJobId = event.jobId;
            handleForgeEvent(event);
          }
        }

        setForgeState({ ok: true, message: "Boilerplate généré. Prêt à être publié en brouillon.", jobId: finalJobId });
        toast.success("Boilerplate généré. Prêt à être publié en brouillon.");
        router.refresh();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Génération échouée.";
        setForgeStage(forgeStageLabels.failed ?? "Échec");
        setForgeState({ ok: false, message });
        toast.error(message);
        router.refresh();
      }
    });
  }

  function publishJob(jobId: string) {
    startTransition(async () => {
      const result = await publishBoilerplateJob(jobId);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function deleteJob(jobId: string) {
    if (!confirm("Supprimer ce job IA et son historique ?")) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/boilerplate-jobs/${jobId}`, { method: "DELETE" });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) throw new Error(data.error || "Suppression impossible.");
        toast.success("Job supprimé.");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Suppression impossible.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      <AdminPageHeader
        eyebrow="Répertoire master • Catalogue officiel"
        title="Gestion des boilerplates"
        description="Administration du catalogue des templates, contrôle de version et tarification, à partir des données enregistrées."
        actions={
          <>
            <AdminButton onClick={refreshData} disabled={isPending}>
              <RefreshCw size={13} className={isPending ? "animate-spin" : undefined} />
              Actualiser
            </AdminButton>
            <AdminButton onClick={() => { setForgeState(forgeInitial); setForgeLogs([]); setForgeStage(""); setForgeOpen(true); }}>
              <Star size={13} /> Générer avec l&apos;IA
            </AdminButton>
            <AdminButton variant="primary" onClick={() => openEditor(null)}>
              <Plus size={13} /> Nouveau boilerplate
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
            accent={kpi.icon === "layers"}
          />
        ))}
      </div>

      <AdminPanel>
        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/30 px-4 py-3">
          <div className="relative min-w-[260px] flex-1">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <AdminInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filtrer les boilerplates par titre, stack ou repository…"
              className="h-8 pl-7 text-[11px]"
            />
          </div>
          <AdminSelect value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>{item === "Tous" ? "Tous les domaines" : item}</option>
            ))}
          </AdminSelect>
          <AdminSelect value={status} onChange={(event) => setStatus(event.target.value)}>
            {statusOptions.map((item) => <option key={item} value={item}>{item}</option>)}
          </AdminSelect>
        </div>

        <AdminTableShell>
          <table className="w-full min-w-[1040px] border-collapse">
            <thead>
              <tr>
                <AdminTh>Modèle & thumbnail</AdminTh>
                <AdminTh>Catégorie</AdminTh>
                <AdminTh>Stack technique</AdminTh>
                <AdminTh>Version</AdminTh>
                <AdminTh>Tags</AdminTh>
                <AdminTh>Prix / formule</AdminTh>
                <AdminTh>Statut</AdminTh>
                <AdminTh>Téléchargements</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-t border-outline-variant/25 hover:bg-surface-container-lowest">
                  <AdminTd>
                    <div className="flex items-center gap-2.5">
                      <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-outline-variant/35 bg-surface-container-lowest">
                        <Image src={item.thumbnail || "/images/catalogue/saas-ai-matrix.png"} alt={item.title} fill sizes="56px" className="object-cover" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-semibold text-on-surface">{item.title}</span>
                        <span className="block max-w-[240px] truncate text-[10px] text-on-surface-variant">{item.repo}</span>
                      </span>
                    </div>
                  </AdminTd>
                  <AdminTd className="text-on-surface-variant">{item.category}</AdminTd>
                  <AdminTd>
                    <div className="flex max-w-[220px] flex-wrap gap-1">
                      {item.stack.map((tech) => (
                        <span key={tech} className="rounded border border-outline-variant/35 bg-surface-container px-2 py-1 text-[9px] text-on-surface-variant">{tech}</span>
                      ))}
                    </div>
                  </AdminTd>
                  <AdminTd className="font-mono text-[10px] text-on-surface-variant">{item.version}</AdminTd>
                  <AdminTd>
                    <AdminBadge tone={item.tag === "LATEST" ? "success" : item.tag === "ARCHIVED" ? "neutral" : item.tag === "BETA" ? "warning" : "info"}>
                      {item.tag || "—"}
                    </AdminBadge>
                  </AdminTd>
                  <AdminTd className="whitespace-nowrap text-on-surface">{item.price}</AdminTd>
                  <AdminTd><AdminBadge tone={statusTone(item.status)} dot>{item.status}</AdminBadge></AdminTd>
                  <AdminTd className="whitespace-nowrap text-on-surface-variant">{item.clones}</AdminTd>
                  <AdminTd>
                    <RowMenu
                      item={item}
                      onEdit={() => openEditor(item)}
                      onTogglePublish={() => togglePublish(item)}
                      onDelete={() => deleteItem(item)}
                      pending={isPending}
                    />
                  </AdminTd>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <Search size={22} className="mx-auto mb-2 text-on-surface-variant" />
                    <p className="text-[12px] font-medium text-on-surface">Aucun boilerplate trouvé</p>
                    <p className="mt-1 text-[11px] text-on-surface-variant">Modifiez la recherche ou les filtres.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableShell>
        <div className="border-t border-outline-variant/30 px-4 py-2.5">
          <p className="text-[10px] text-on-surface-variant">Affichage de {filtered.length} modèles sur {catalogStats.total} enregistrés</p>
        </div>
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader
          title="Boilerplate Forge (IA)"
          description="Génère un starter SaaS à partir d'une spécification, puis le publie en brouillon."
          action={<AdminBadge tone="info">{jobs.length} job(s)</AdminBadge>}
        />
        <div className="space-y-2 px-4 pb-4">
          {jobs.length === 0 ? (
            <p className="text-[11px] text-on-surface-variant">Aucun job de génération pour le moment.</p>
          ) : (
            jobs.slice(0, 5).map((job) => (
              <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-outline-variant/25 bg-surface-container-lowest px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-on-surface">{job.spec.title || job.spec.slug || job.id}</p>
                  <p className="text-[10px] text-on-surface-variant">{job.status} • {job.fileCount} fichiers • {job.recipe}</p>
                </div>
                <div className="flex items-center gap-2">
                  {job.artifactPath && (
                    <a href={`/api/admin/boilerplate-jobs/${job.id}/download`} className="text-[10px] font-semibold text-primary-text hover:underline">ZIP</a>
                  )}
                  {job.status === "done" && (
                    <AdminButton size="sm" onClick={() => publishJob(job.id)} disabled={isPending}>Publier en brouillon</AdminButton>
                  )}
                  <AdminButton size="sm" variant="danger" onClick={() => deleteJob(job.id)} disabled={isPending}>Supprimer</AdminButton>
                </div>
              </div>
            ))
          )}
          {forgeState.message && (
            <p className={`text-[11px] ${forgeState.ok ? "text-emerald-400" : "text-red-300"}`}>{forgeState.message}</p>
          )}
        </div>
      </AdminPanel>

      <div className="grid gap-3 lg:grid-cols-3">
        <AdminPanel>
          <AdminPanelHeader title="Clones hebdomadaires" description="Derniers 7 jours" />
          <div className="px-2 pb-3 sm:px-3">
            <ClonesBarChart data={data.weeklyClones} />
          </div>
        </AdminPanel>

        <AdminPanel>
          <AdminPanelHeader
            title="État du catalogue"
            description="Valeurs calculées à partir de la base de données"
            action={<AdminBadge tone="success">{catalogStats.total} modèles</AdminBadge>}
          />
          <div className="space-y-2 px-4 pb-4 text-[11px]">
            {[
              { icon: Webhook, label: "Dépôts référencés", value: String(catalogStats.total) },
              { icon: GitBranch, label: "Catégories actives", value: String(catalogStats.categories) },
              { icon: CheckCircle2, label: "Modèles publiés", value: `${catalogStats.published} / ${catalogStats.total}` },
              { icon: ShieldCheck, label: "Clones enregistrés", value: String(catalogStats.clones) },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-2 border-b border-outline-variant/25 py-1.5 last:border-0">
                  <Icon size={12} className="text-on-surface-variant" />
                  <span className="flex-1 text-on-surface-variant">{item.label}</span>
                  <span className="font-semibold text-on-surface">{item.value}</span>
                </div>
              );
            })}
          </div>
        </AdminPanel>

        <AdminPanel>
          <AdminPanelHeader title="Actions rapides catalogue" description="Maintenance du répertoire" />
          <div className="space-y-1.5 px-4 pb-4">
            <AdminButton size="sm" className="w-full justify-start" onClick={refreshData} disabled={isPending}>
              <RefreshCw size={12} /> Actualiser le catalogue
            </AdminButton>
            <AdminButton size="sm" className="w-full justify-start" onClick={exportCatalog}>
              <Download size={12} /> Exporter le catalogue
            </AdminButton>
            <AdminButton
              size="sm"
              className="w-full justify-start"
              onClick={() => {
                navigator.clipboard?.writeText(rows.map((item) => item.repo).filter(Boolean).join("\n"));
                toast.success("Dépôts copiés");
              }}
            >
              <Copy size={12} /> Copier la liste des dépôts
            </AdminButton>
            <Link href="/admin/statistiques">
              <AdminButton size="sm" className="w-full justify-start">
                <Star size={12} /> Voir les statistiques
              </AdminButton>
            </Link>
          </div>
        </AdminPanel>
      </div>

      <AdminModal
        open={forgeOpen}
        onClose={() => setForgeOpen(false)}
        title="Générer un boilerplate avec l'IA"
        description="Phase 1 : recette SaaS starter. La génération produit un blueprint, des fichiers, un ZIP, puis un job publiable en brouillon."
        footer={
          <>
            <AdminButton onClick={() => setForgeOpen(false)}>Fermer</AdminButton>
            <AdminButton type="submit" form="forge-form" variant="primary" disabled={forgePending}>
              <Star size={13} /> {forgePending ? "Génération…" : "Lancer la génération"}
            </AdminButton>
          </>
        }
      >
        <form id="forge-form" action={submitForge} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Titre</FieldLabel>
              <AdminInput name="title" required maxLength={120} placeholder="SaaS AI Starter" />
            </label>
            <label className="block space-y-1">
              <FieldLabel>Slug</FieldLabel>
              <AdminInput name="slug" required maxLength={80} placeholder="saas-ai-starter" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Catégorie</FieldLabel>
              <AdminSelect className="h-9 w-full" name="category" defaultValue="SaaS">
                <option value="SaaS">SaaS</option>
                <option value="E-commerce">E-commerce</option>
                <option value="IA & Copilotes">IA & Copilotes</option>
                <option value="Micro-services">Micro-services</option>
              </AdminSelect>
            </label>
            <label className="block space-y-1">
              <FieldLabel>Audience cible</FieldLabel>
              <AdminInput name="targetAudience" required maxLength={300} placeholder="Startup B2B early-stage" />
            </label>
          </div>
          <label className="block space-y-1">
            <FieldLabel>Description</FieldLabel>
            <AdminInput name="description" required maxLength={1000} placeholder="Starter SaaS avec auth, dashboard, billing-ready..." />
          </label>
          <label className="block space-y-1">
            <FieldLabel>Stack (séparée par des virgules)</FieldLabel>
            <AdminInput name="stack" defaultValue="Next.js, TypeScript, Tailwind CSS, Supabase" />
          </label>
          <label className="block space-y-1">
            <FieldLabel>Fonctionnalités (une par ligne ou virgule)</FieldLabel>
            <textarea name="features" required rows={4} className="w-full rounded-lg border border-outline-variant/35 bg-surface-container-low px-3 py-2 text-[12px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-emerald-500/40 focus:outline-none focus:ring-1 focus:ring-emerald-500/30" placeholder={"Authentification\nDashboard\nBilling\nRBAC"} />
          </label>
          {(forgePending || forgeStage) && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-lg border border-outline-variant/35 bg-surface-container-low px-3 py-2 text-[11px] text-on-surface">
                <RefreshCw size={12} className={forgePending ? "animate-spin" : undefined} />
                <span className="flex-1">{forgeStage || "Génération en cours…"}</span>
              </div>
              {forgeLogs.length > 0 && (
                <div className="max-h-40 overflow-auto rounded-lg border border-outline-variant/35 bg-surface-container-lowest px-3 py-2 font-mono text-[10px] leading-relaxed text-on-surface-variant">
                  {forgeLogs.map((line, index) => (
                    <div key={`${index}-${line}`} className="whitespace-pre-wrap break-all">{line}</div>
                  ))}
                </div>
              )}
            </div>
          )}
          {forgeState.message && (
            <p role="status" className={`rounded-lg border px-3 py-2 text-[11px] ${forgeState.ok ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300" : "border-red-500/20 bg-red-500/10 text-red-300"}`}>
              {forgeState.message}
            </p>
          )}
        </form>
      </AdminModal>

      <AdminModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? `Modifier ${editing.title}` : "Nouveau boilerplate"}
        description="L'enregistrement est effectué dans la base de données via l'action serveur."
        footer={
          <>
            <AdminButton onClick={() => setEditorOpen(false)}>Annuler</AdminButton>
            <AdminButton type="submit" form="boilerplate-form" variant="primary" disabled={saving || isPending}>
              <Tags size={13} /> {saving ? "Enregistrement…" : "Enregistrer"}
            </AdminButton>
          </>
        }
      >
        <form key={editing?.id ?? "new"} id="boilerplate-form" action={saveEditor} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Identifiant</FieldLabel>
              <AdminInput name="id" required readOnly={Boolean(editing)} defaultValue={editing?.id ?? ""} placeholder="mon-modele" />
            </label>
            <label className="block space-y-1">
              <FieldLabel>Version</FieldLabel>
              <AdminInput name="version" defaultValue={editing?.version ?? "v1.0"} placeholder="v1.0" />
            </label>
          </div>
          <label className="block space-y-1">
            <FieldLabel>Titre du modèle</FieldLabel>
            <AdminInput name="title" required defaultValue={editing?.title ?? ""} placeholder="SaaS AI Copilot Starter" />
          </label>
          <label className="block space-y-1">
            <FieldLabel>Repository GitHub</FieldLabel>
            <AdminInput name="repo" defaultValue={editing?.repo ?? ""} placeholder="github.com/netero.org/mon-modele" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Catégorie</FieldLabel>
              <AdminSelect className="h-9 w-full" name="category" defaultValue={editing?.category ?? categories[1] ?? "SaaS"}>
                {categories.filter((item) => item !== "Tous").map((item) => <option key={item} value={item}>{item}</option>)}
              </AdminSelect>
            </label>
            <label className="block space-y-1">
              <FieldLabel>Prix</FieldLabel>
              <AdminInput name="price" defaultValue={editing ? editing.price.replace(/[^\d]/g, "") : ""} placeholder="299" inputMode="numeric" />
            </label>
          </div>
          <label className="block space-y-1">
            <FieldLabel>Stack (séparée par des virgules)</FieldLabel>
            <AdminInput name="stack" defaultValue={editing?.stack.join(", ") ?? ""} placeholder="Next.js, Prisma, Stripe" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Tag</FieldLabel>
              <AdminInput name="tag" defaultValue={editing?.tag ?? ""} placeholder="LATEST" />
            </label>
            <label className="block space-y-1">
              <FieldLabel>Statut</FieldLabel>
              <AdminSelect className="h-9 w-full" name="status" defaultValue={editing?.status ?? "Brouillon"}>
                {statusOptions.slice(1).map((item) => <option key={item} value={item}>{item}</option>)}
              </AdminSelect>
            </label>
          </div>
          <label className="block space-y-1">
            <FieldLabel>Thumbnail</FieldLabel>
            <AdminInput name="thumbnail" defaultValue={editing?.thumbnail ?? ""} placeholder="/images/catalogue/mon-modele.png" />
          </label>
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              {error}
            </p>
          )}
        </form>
      </AdminModal>
    </div>
  );
}
