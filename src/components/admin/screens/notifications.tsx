"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellRing,
  CheckCheck,
  CreditCard,
  Cpu,
  Plus,
  RefreshCw,
  Settings2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { AdminActionState } from "@/app/admin/actions";
import { createAdminNotification, deleteAdminNotification, markAdminNotificationRead } from "@/app/admin/actions";
import type { AdminKpi, AdminNotification, AdminTone } from "@/lib/data/admin";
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
  AdminTabs,
  FieldLabel,
} from "@/components/admin/ui";

type NotificationsData = { kpis: AdminKpi[]; rows: AdminNotification[] };
type Category = "Toutes" | AdminNotification["category"];

const initialState: AdminActionState = { ok: false, message: "" };

const toneStyles: Record<AdminTone, { icon: typeof Bell; className: string }> = {
  success: { icon: CheckCheck, className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300" },
  warning: { icon: BellRing, className: "border-amber-500/20 bg-amber-500/10 text-amber-300" },
  danger: { icon: ShieldAlert, className: "border-red-500/20 bg-red-500/10 text-red-300" },
  info: { icon: Cpu, className: "border-sky-500/20 bg-sky-500/10 text-sky-300" },
  neutral: { icon: CreditCard, className: "border-outline-variant/35 bg-surface-container text-on-surface-variant" },
};

export function AdminNotificationsScreen({ data }: { data: NotificationsData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [composerKey, setComposerKey] = useState(0);
  const [category, setCategory] = useState<Category>("Toutes");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  const items = data.rows;

  async function publishNotification(formData: FormData) {
    setCreating(true);
    setError("");
    const result = await createAdminNotification(initialState, formData);
    setCreating(false);
    if (!result.ok) {
      setError(result.message);
      toast.error(result.message);
      return;
    }
    setComposerOpen(false);
    setComposerKey((value) => value + 1);
    toast.success(result.message);
    router.refresh();
  }

  const unread = items.filter((item) => !item.read).length;
  const categories = useMemo<Category[]>(
    () => ["Toutes", ...Array.from(new Set(data.rows.map((item) => item.category)))],
    [data.rows]
  );

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesCategory = category === "Toutes" || item.category === category;
        const matchesUnread = !unreadOnly || !item.read;
        return matchesCategory && matchesUnread;
      }),
    [items, category, unreadOnly]
  );

  const kpis = data.kpis.map((kpi) =>
    kpi.label === "Non lues" ? { ...kpi, value: String(unread) } : kpi
  );

  function refreshData() {
    startTransition(() => {
      router.refresh();
      toast.success("Notifications actualisées");
    });
  }

  function toggleRead(item: AdminNotification) {
    startTransition(async () => {
      if (item.read) return;
      const result = await markAdminNotificationRead(item.id);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function markAll() {
    startTransition(async () => {
      const results = await Promise.all(
        items.filter((item) => !item.read).map((item) => markAdminNotificationRead(item.id))
      );
      const failed = results.find((result) => !result.ok);
      if (failed) {
        toast.error(failed.message);
        return;
      }
      toast.success("Notifications marquées comme lues", { description: `${unread} alerte(s) traitée(s).` });
      router.refresh();
    });
  }

  function remove(item: AdminNotification) {
    startTransition(async () => {
      const result = await deleteAdminNotification(item.id);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <AdminPageHeader
        eyebrow="Console système › Centre d'alertes"
        title="Notifications"
        description="Alertes système, sécurité, facturation et activité du moteur IA, enregistrées dans la plateforme."
        actions={
          <>
            <Link href="/admin/parametres">
              <AdminButton><Settings2 size={13} /> Paramètres d’alertes</AdminButton>
            </Link>
            <AdminButton onClick={refreshData} disabled={isPending}>
              <RefreshCw size={13} className={isPending ? "animate-spin" : undefined} /> Actualiser
            </AdminButton>
            <AdminButton variant="primary" onClick={() => setComposerOpen(true)}>
              <Plus size={13} /> Nouvelle notification
            </AdminButton>
            <AdminButton variant="primary" onClick={markAll} disabled={unread === 0 || isPending}>
              <CheckCheck size={13} /> Tout marquer comme lu
            </AdminButton>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-2.5">
        {kpis.map((kpi) => (
          <AdminKpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            hint={kpi.hint}
            trend={kpi.trend}
            icon={<AdminKpiIcon name={kpi.icon} />}
            accent={kpi.icon === "bell"}
          />
        ))}
      </div>

      <AdminPanel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/30 px-4 py-3">
          <AdminTabs
            tabs={categories.map((item) => ({
              value: item,
              label: item === "Toutes" ? `Toutes (${items.length})` : item,
            }))}
            value={category}
            onChange={setCategory}
          />
          <label className="flex cursor-pointer items-center gap-2 text-[10px] text-on-surface-variant">
            <input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} className="h-3.5 w-3.5 accent-emerald-500" />
            Non lues uniquement
          </label>
        </div>

        <ul className="divide-y divide-outline-variant/25">
          {filtered.map((item) => {
            const style = toneStyles[item.tone] ?? toneStyles.neutral;
            const Icon = style.icon;
            return (
              <li key={item.id} className={`flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-container-lowest ${item.read ? "opacity-70" : ""}`}>
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${style.className}`}>
                  <Icon size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-[12px] ${item.read ? "font-medium text-on-surface-variant" : "font-semibold text-on-surface"}`}>{item.title}</p>
                    <AdminBadge tone={item.tone}>{item.category}</AdminBadge>
                    {!item.read && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{item.detail}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-wide text-on-surface-variant/70">{item.time}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => toggleRead(item)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface disabled:opacity-50"
                    aria-label={item.read ? "Marquer comme non lue" : "Marquer comme lue"}
                  >
                    <CheckCheck size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => remove(item)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
                    aria-label="Supprimer la notification"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="px-4 py-14 text-center">
              <Bell size={22} className="mx-auto mb-2 text-on-surface-variant" />
              <p className="text-[12px] font-medium text-on-surface">Aucune notification</p>
              <p className="mt-1 text-[11px] text-on-surface-variant">Tout est à jour dans cette catégorie.</p>
            </li>
          )}
        </ul>
      </AdminPanel>

      <AdminModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title="Nouvelle notification"
        description="Publication enregistrée dans le journal de la plateforme."
        footer={
          <>
            <AdminButton onClick={() => setComposerOpen(false)}>Annuler</AdminButton>
            <AdminButton type="submit" form="notification-form" variant="primary" disabled={creating || isPending}>
              {creating ? "Publication…" : "Publier"}
            </AdminButton>
          </>
        }
      >
        <form key={composerKey} id="notification-form" action={publishNotification} className="space-y-3">
          <label className="block space-y-1">
            <FieldLabel>Titre</FieldLabel>
            <AdminInput name="title" required placeholder="Mise à jour de la plateforme" />
          </label>
          <label className="block space-y-1">
            <FieldLabel>Détail</FieldLabel>
            <textarea
              name="detail"
              rows={3}
              placeholder="Description de l'événement"
              className="w-full rounded-lg border border-outline-variant/35 bg-surface-container-low px-3 py-2 text-[12px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-emerald-500/40 focus:outline-none focus:ring-1 focus:ring-emerald-500/30"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Catégorie</FieldLabel>
              <AdminSelect className="h-9 w-full" name="category" defaultValue="Système">
                {["Système", "Paiement", "Sécurité", "IA"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </AdminSelect>
            </label>
            <label className="block space-y-1">
              <FieldLabel>Ton</FieldLabel>
              <AdminSelect className="h-9 w-full" name="tone" defaultValue="info">
                {["success", "warning", "danger", "info", "neutral"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </AdminSelect>
            </label>
          </div>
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
