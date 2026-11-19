"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  MoreHorizontal,
  Search,
  ShieldOff,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { AdminUserRecord } from "@/lib/data/admin-users";
import type { UserPlan, UserRole, UserStatus } from "@/lib/auth";
import { setUserStatus } from "@/app/(dashboard)/dashboard/actions";
import { getInitials, formatDate, planLabel } from "@/lib/format";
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

type StatusFilter = "Tous" | UserStatus;

const gradients = [
  "from-[#10B981] to-[#0F766E]",
  "from-[#8E9192] to-[#444748]",
  "from-[#34D399] to-[#237A5B]",
  "from-[#757778] to-[#353534]",
  "from-[#6EE7B7] to-[#047857]",
];

function statusLabel(status: UserStatus) {
  if (status === "suspended") return "Suspendu";
  if (status === "pending") return "En attente";
  return "Actif";
}

function roleLabel(role: UserRole) {
  return role === "admin" ? "Administrateur" : "Utilisateur";
}

function planTone(plan: UserPlan) {
  if (plan === "lifetime") return "info" as const;
  if (plan === "pro") return "success" as const;
  return "neutral" as const;
}

function statusTone(status: UserStatus) {
  if (status === "active") return "success" as const;
  if (status === "suspended") return "danger" as const;
  return "warning" as const;
}

function gradientFor(id: string) {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i);
  return gradients[sum % gradients.length];
}

function RowMenu({
  user,
  onToggleSuspend,
  pending,
}: {
  user: AdminUserRecord;
  onToggleSuspend: () => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const suspended = user.status === "suspended";
  return (
    <div className="relative flex justify-end">
      <button
        type="button"
        aria-label={`Actions pour ${user.name}`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
      >
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-lg border border-outline-variant/35 bg-surface-container-low py-1 shadow-xl">
          <Link
            href={`/admin/utilisateurs/${user.id}`}
            className="block px-3 py-1.5 text-[11px] text-on-surface hover:bg-surface-container-high"
          >
            Voir la fiche
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              onToggleSuspend();
              setOpen(false);
            }}
            className="block w-full px-3 py-1.5 text-left text-[11px] text-on-surface hover:bg-surface-container-high disabled:opacity-50"
          >
            {suspended ? "Réactiver le compte" : "Suspendre le compte"}
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminUsersScreen({
  users,
  initialQuery = "",
}: {
  users: AdminUserRecord[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<StatusFilter>("Tous");
  const [plan, setPlan] = useState("Tous");
  const [role, setRole] = useState("Tous");
  const [selected, setSelected] = useState<string[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Utilisateur");
  const [invitePlan, setInvitePlan] = useState("free");

  const counts = useMemo(() => {
    const active = users.filter((user) => user.status === "active").length;
    const pending = users.filter((user) => user.status === "pending").length;
    const suspended = users.filter((user) => user.status === "suspended").length;
    const premium = users.filter((user) => user.plan !== "free").length;
    const admins = users.filter((user) => user.role === "admin").length;
    return { active, pending, suspended, premium, admins };
  }, [users]);

  const kpis = useMemo(
    () => [
      { label: "Utilisateurs totaux", value: String(users.length), hint: "Comptes enregistrés", trend: "flat" as const, icon: "users" },
      { label: "Comptes actifs", value: String(counts.active), hint: `${counts.suspended} suspendu(s)`, trend: "up" as const, icon: "activity" },
      { label: "Abonnés premium", value: String(counts.premium), hint: "Plans Pro & Lifetime", trend: "up" as const, icon: "crown" },
      { label: "Administrateurs", value: String(counts.admins), hint: "Accès console", trend: "flat" as const, icon: "shield" },
    ],
    [users.length, counts]
  );

  const plans = useMemo(
    () => ["Tous", ...Array.from(new Set(users.map((user) => user.plan)))],
    [users]
  );
  const roles = useMemo(
    () => ["Tous", ...Array.from(new Set(users.map((user) => user.role)))],
    [users]
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesQuery =
        !normalized ||
        [user.name, user.email, user.username ?? "", user.role, user.plan].some((value) =>
          value.toLowerCase().includes(normalized)
        );
      const matchesStatus = status === "Tous" || user.status === status;
      const matchesPlan = plan === "Tous" || user.plan === plan;
      const matchesRole = role === "Tous" || user.role === role;
      return matchesQuery && matchesStatus && matchesPlan && matchesRole;
    });
  }, [users, query, status, plan, role]);

  const allSelected = filtered.length > 0 && filtered.every((user) => selected.includes(user.id));

  function toggleAll() {
    if (allSelected) setSelected([]);
    else setSelected(filtered.map((user) => user.id));
  }

  function toggleOne(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  }

  function changeStatus(ids: string[], next: UserStatus) {
    if (ids.length === 0) return;
    startTransition(async () => {
      const results = await Promise.all(ids.map((id) => setUserStatus(id, next)));
      const failed = results.filter((result) => !result.ok);
      if (failed.length === 0) {
        toast.success(next === "suspended" ? "Compte(s) suspendu(s)" : "Compte(s) réactivé(s)", {
          description: `${ids.length} utilisateur(s) mis à jour.`,
        });
        setSelected([]);
        router.refresh();
      } else {
        toast.error("Mise à jour impossible", { description: failed[0].message });
      }
    });
  }

  function exportRows(rows: AdminUserRecord[]) {
    downloadCsv("netero-utilisateurs.csv", [
      ["Nom", "Email", "Rôle", "Formule", "Projets", "Inscription", "2FA", "Statut"],
      ...rows.map((user) => [
        user.name,
        user.email,
        roleLabel(user.role),
        planLabel(user.plan),
        user.projects,
        formatDate(user.createdAt),
        user.twoFactorEnabled ? "Activé" : "Désactivé",
        statusLabel(user.status),
      ]),
    ]);
    toast.success("Export généré", { description: `${rows.length} utilisateur(s) exporté(s) en CSV.` });
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      <AdminPageHeader
        eyebrow="Gestion des accès • RBAC & identités"
        title="Utilisateurs"
        description="Gérez les comptes, rôles, formules d'abonnement et politiques de sécurité de la plateforme."
        actions={
          <>
            <AdminButton onClick={() => exportRows(filtered)}>
              <Download size={13} />
              Exporter CSV
            </AdminButton>
            <AdminButton variant="primary" onClick={() => setInviteOpen(true)}>
              <UserPlus size={13} />
              Inviter un utilisateur
            </AdminButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {kpis.map((kpi) => (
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
              { value: "Tous" as StatusFilter, label: `Tous (${users.length})` },
              { value: "active" as StatusFilter, label: `Actifs (${counts.active})` },
              { value: "pending" as StatusFilter, label: `En attente (${counts.pending})` },
              { value: "suspended" as StatusFilter, label: `Suspendus (${counts.suspended})` },
            ]}
            value={status}
            onChange={setStatus}
          />
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
              <AdminInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher nom, email…"
                className="h-8 w-[190px] pl-7 text-[11px]"
              />
            </div>
            <AdminSelect value={plan} onChange={(event) => setPlan(event.target.value)}>
              {plans.map((item) => (
                <option key={item} value={item}>{item === "Tous" ? "Tous les plans" : planLabel(item as UserPlan)}</option>
              ))}
            </AdminSelect>
            <AdminSelect value={role} onChange={(event) => setRole(event.target.value)}>
              {roles.map((item) => (
                <option key={item} value={item}>{item === "Tous" ? "Tous les rôles" : roleLabel(item as UserRole)}</option>
              ))}
            </AdminSelect>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-2">
            <span className="text-[11px] font-medium text-emerald-200">{selected.length} sélectionné(s)</span>
            <div className="ml-auto flex items-center gap-2">
              <AdminButton size="sm" onClick={() => exportRows(filtered.filter((user) => selected.includes(user.id)))}>
                Exporter
              </AdminButton>
              <AdminButton
                size="sm"
                variant="danger"
                disabled={isPending}
                onClick={() => changeStatus(selected, "suspended")}
              >
                Suspendre
              </AdminButton>
              <AdminButton size="sm" variant="ghost" onClick={() => setSelected([])}>
                Annuler
              </AdminButton>
            </div>
          </div>
        )}

        <AdminTableShell>
          <table className="w-full min-w-[920px] border-collapse">
            <thead>
              <tr>
                <AdminTh className="w-9">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Tout sélectionner"
                    className="h-3.5 w-3.5 accent-emerald-500"
                  />
                </AdminTh>
                <AdminTh>Utilisateur</AdminTh>
                <AdminTh>Rôle</AdminTh>
                <AdminTh>Formule</AdminTh>
                <AdminTh>Projets</AdminTh>
                <AdminTh>Inscription</AdminTh>
                <AdminTh>2FA</AdminTh>
                <AdminTh>Statut</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id} className="border-t border-outline-variant/25 transition-colors hover:bg-surface-container-lowest">
                  <AdminTd>
                    <input
                      type="checkbox"
                      checked={selected.includes(user.id)}
                      onChange={() => toggleOne(user.id)}
                      aria-label={`Sélectionner ${user.name}`}
                      className="h-3.5 w-3.5 accent-emerald-500"
                    />
                  </AdminTd>
                  <AdminTd>
                    <Link href={`/admin/utilisateurs/${user.id}`} className="flex items-center gap-2.5">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${gradientFor(user.id)} text-[10px] font-bold text-white`}>
                        {getInitials(user.name, user.email)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-on-surface hover:text-emerald-300">{user.name}</span>
                        <span className="block truncate text-[10px] text-on-surface-variant">{user.email}</span>
                      </span>
                    </Link>
                  </AdminTd>
                  <AdminTd className="text-on-surface-variant">{roleLabel(user.role)}</AdminTd>
                  <AdminTd><AdminBadge tone={planTone(user.plan)}>{planLabel(user.plan)}</AdminBadge></AdminTd>
                  <AdminTd className="font-semibold">{user.projects}</AdminTd>
                  <AdminTd className="whitespace-nowrap text-on-surface-variant">{formatDate(user.createdAt)}</AdminTd>
                  <AdminTd>
                    {user.twoFactorEnabled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 size={13} /> Activé
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-on-surface-variant">
                        <ShieldOff size={13} /> Non
                      </span>
                    )}
                  </AdminTd>
                  <AdminTd><AdminBadge tone={statusTone(user.status)} dot>{statusLabel(user.status)}</AdminBadge></AdminTd>
                  <AdminTd>
                    <RowMenu
                      user={user}
                      pending={isPending}
                      onToggleSuspend={() =>
                        changeStatus([user.id], user.status === "suspended" ? "active" : "suspended")
                      }
                    />
                  </AdminTd>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <Users size={22} className="mx-auto mb-2 text-on-surface-variant" />
                    <p className="text-[12px] font-medium text-on-surface">Aucun utilisateur trouvé</p>
                    <p className="mt-1 text-[11px] text-on-surface-variant">Ajustez les filtres ou la recherche.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableShell>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/30 px-4 py-2.5">
          <p className="text-[10px] text-on-surface-variant">
            {filtered.length} résultat(s) affiché(s) sur {users.length} compte(s)
          </p>
          <div className="flex items-center gap-1">
            <AdminButton size="sm" variant="ghost" disabled>
              <ChevronLeft size={13} /> Précédent
            </AdminButton>
            <span className="px-2 text-[10px] font-semibold text-on-surface">1 / 1</span>
            <AdminButton size="sm" variant="ghost" disabled>
              Suivant <ChevronRight size={13} />
            </AdminButton>
          </div>
        </div>
      </AdminPanel>

      <AdminModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Inviter un utilisateur"
        description="Un email d'activation avec lien sécurisé sera envoyé immédiatement."
        footer={
          <>
            <AdminButton onClick={() => setInviteOpen(false)}>Annuler</AdminButton>
            <AdminButton
              variant="primary"
              onClick={() => {
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail)) {
                  toast.error("Email invalide", { description: "Saisissez une adresse email professionnelle valide." });
                  return;
                }
                toast.success("Invitation envoyée", { description: `${inviteEmail} • ${planLabel(invitePlan as UserPlan)} • ${inviteRole}` });
                setInviteOpen(false);
                setInviteEmail("");
              }}
            >
              Envoyer l’invitation
            </AdminButton>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <FieldLabel>Adresse email</FieldLabel>
            <AdminInput
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder="nom@entreprise.com"
              type="email"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <FieldLabel>Rôle</FieldLabel>
              <AdminSelect
                className="h-9 w-full"
                value={inviteRole}
                onChange={(event) => setInviteRole(event.target.value)}
              >
                {["Utilisateur", "Administrateur"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </AdminSelect>
            </label>
            <label className="block space-y-1">
              <FieldLabel>Formule</FieldLabel>
              <AdminSelect
                className="h-9 w-full"
                value={invitePlan}
                onChange={(event) => setInvitePlan(event.target.value)}
              >
                {(["free", "pro", "lifetime"] as UserPlan[]).map((item) => (
                  <option key={item} value={item}>{planLabel(item)}</option>
                ))}
              </AdminSelect>
            </label>
          </div>
        </div>
      </AdminModal>
    </div>
  );
}
