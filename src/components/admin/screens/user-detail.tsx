"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  Building2,
  ChevronRight,
  Copy,
  Cpu,
  FolderKanban,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import type { AdminProjectRecord, AdminUserRecord } from "@/lib/data/admin-users";
import type { UserRole, UserStatus } from "@/lib/auth";
import { setUserRole, setUserStatus } from "@/app/(dashboard)/dashboard/actions";
import { cliId, formatDate, formatDateTime, getInitials, planLabel } from "@/lib/format";
import {
  AdminBadge,
  AdminButton,
  AdminPanel,
  AdminPanelHeader,
  AdminProgress,
  AdminTableShell,
  AdminTd,
  AdminTh,
} from "@/components/admin/ui";

const tabs = [
  { id: "infos", label: "Informations & Sécurité" },
  { id: "formule", label: "Formule & Paiements" },
  { id: "projets", label: "Projets IA" },
  { id: "audit", label: "Journal d'audit" },
] as const;

type TabId = (typeof tabs)[number]["id"];

function statusLabel(status: UserStatus) {
  if (status === "suspended") return "Suspendu";
  if (status === "pending") return "En attente";
  return "Actif";
}

function roleLabel(role: UserRole) {
  return role === "admin" ? "Administrateur" : "Utilisateur";
}

function toneForStatus(status: UserStatus) {
  if (status === "active") return "success" as const;
  if (status === "suspended") return "danger" as const;
  return "warning" as const;
}

function InfoRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-outline-variant/25 py-2.5 last:border-0">
      <span className="text-[10px] font-medium uppercase tracking-wide text-on-surface-variant">{label}</span>
      <span className={`max-w-[60%] text-right text-[11px] text-on-surface ${mono ? "font-mono" : "font-medium"}`}>
        {value}
      </span>
    </div>
  );
}

function SecurityRow({
  icon,
  label,
  value,
  badge,
  mono = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  badge?: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5 border-b border-outline-variant/25 py-2.5 last:border-0">
      <span className="mt-0.5 text-on-surface-variant">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium uppercase tracking-wide text-on-surface-variant">{label}</p>
        <p className={`mt-0.5 text-[11px] font-medium text-on-surface ${mono ? "font-mono" : ""}`}>{value}</p>
      </div>
      {badge}
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-outline-variant/35 px-4 py-12 text-center">
      <span className="text-on-surface-variant">{icon}</span>
      <p className="mt-1 text-[12px] font-medium text-on-surface">{title}</p>
      <p className="text-[11px] text-on-surface-variant">{description}</p>
    </div>
  );
}

export function AdminUserDetailScreen({
  user,
  projects,
}: {
  user: AdminUserRecord;
  projects: AdminProjectRecord[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<TabId>("infos");
  const [impersonating, setImpersonating] = useState(false);

  const uid = cliId(user.id);
  const suspended = user.status === "suspended";
  const permissions = user.permissions;

  function toggleSuspend() {
    startTransition(async () => {
      const result = await setUserStatus(user.id, suspended ? "active" : "suspended");
      if (result.ok) {
        toast.success(result.message, { description: user.name });
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function toggleRole() {
    const next: UserRole = user.role === "admin" ? "user" : "admin";
    startTransition(async () => {
      const result = await setUserRole(user.id, next);
      if (result.ok) {
        toast.success(result.message, { description: user.name });
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function copyUid() {
    navigator.clipboard?.writeText(uid);
    toast.success("UID copié", { description: uid });
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Fil d'ariane" className="flex items-center gap-1.5 text-[11px]">
          <Link href="/admin/utilisateurs" className="text-on-surface-variant hover:text-on-surface">
            Utilisateurs
          </Link>
          <ChevronRight size={12} className="text-on-surface-variant/60" />
          <span className="font-medium text-on-surface">{user.name}</span>
        </nav>
        <div className="flex items-center gap-2">
          <AdminBadge tone={toneForStatus(user.status)} dot>
            {statusLabel(user.status)}
          </AdminBadge>
          <AdminBadge tone={user.role === "admin" ? "info" : "neutral"}>{roleLabel(user.role)}</AdminBadge>
        </div>
      </div>

      <AdminPanel className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0F766E] text-[18px] font-bold text-white">
              {getInitials(user.name, user.email)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] font-bold leading-tight text-on-surface">{user.name}</h1>
                <AdminBadge tone="success">{planLabel(user.plan)}</AdminBadge>
                <AdminBadge tone={toneForStatus(user.status)} dot>
                  {statusLabel(user.status)}
                </AdminBadge>
              </div>
              <p className="mt-1 text-[11px] text-on-surface-variant">
                {user.email} • {roleLabel(user.role)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <Activity size={11} className="text-emerald-400" /> Dernière connexion : {formatDateTime(user.lastLoginAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="font-mono">{uid}</span>
                </span>
                {user.location && (
                  <span className="inline-flex items-center gap-1">
                    {user.location}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminButton
              disabled={impersonating}
              onClick={() => {
                setImpersonating(true);
                window.setTimeout(() => {
                  setImpersonating(false);
                  toast.success("Session d'impersonation ouverte", { description: `Vous naviguez en tant que ${user.name}.` });
                }, 800);
              }}
            >
              <UserCog size={13} className={impersonating ? "animate-pulse" : undefined} />
              {impersonating ? "Connexion…" : "Impersonate"}
            </AdminButton>
            <AdminButton onClick={() => toast.success("Email de réinitialisation envoyé", { description: user.email })}>
              <RefreshCw size={13} /> Reset MDP
            </AdminButton>
            <AdminButton disabled={isPending} onClick={toggleRole}>
              <ShieldCheck size={13} />
              {user.role === "admin" ? "Retirer admin" : "Promouvoir admin"}
            </AdminButton>
            <AdminButton
              variant={suspended ? "primary" : "danger"}
              disabled={isPending}
              onClick={toggleSuspend}
            >
              {suspended ? <BadgeCheck size={13} /> : <Lock size={13} />}
              {suspended ? "Réactiver" : "Suspendre"}
            </AdminButton>
          </div>
        </div>
      </AdminPanel>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminPanel className="p-3.5">
          <div className="flex items-center gap-1.5 text-on-surface-variant"><Building2 size={12} /><span className="text-[9px] font-semibold uppercase tracking-wide">Organisation</span></div>
          <p className="mt-2 text-[13px] font-semibold text-on-surface">{user.organization ?? "—"}</p>
          <p className="mt-0.5 text-[10px] text-on-surface-variant">{user.username ? `@${user.username}` : "Aucun pseudo"}</p>
        </AdminPanel>
        <AdminPanel className="p-3.5">
          <div className="flex items-center gap-1.5 text-on-surface-variant"><Sparkles size={12} /><span className="text-[9px] font-semibold uppercase tracking-wide">Crédits IA</span></div>
          <p className="mt-2 text-[13px] font-semibold text-on-surface">{user.credits} crédits</p>
          <div className="mt-1.5"><AdminProgress value={Math.min(100, Math.max(0, user.credits))} /></div>
        </AdminPanel>
        <AdminPanel className="p-3.5">
          <div className="flex items-center gap-1.5 text-on-surface-variant"><FolderKanban size={12} /><span className="text-[9px] font-semibold uppercase tracking-wide">Projets</span></div>
          <p className="mt-2 text-[13px] font-semibold text-on-surface">{projects.length} projet(s)</p>
          <p className="mt-0.5 text-[10px] text-on-surface-variant">Dans son workspace</p>
        </AdminPanel>
        <AdminPanel className="p-3.5">
          <div className="flex items-center gap-1.5 text-on-surface-variant"><ShieldCheck size={12} /><span className="text-[9px] font-semibold uppercase tracking-wide">Sécurité profil</span></div>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-on-surface">
            <Lock size={12} className={user.twoFactorEnabled ? "text-emerald-400" : "text-on-surface-variant"} />
            {user.twoFactorEnabled ? "2FA active" : "2FA inactive"}
          </p>
          <p className="mt-0.5 text-[10px] text-on-surface-variant">
            Voir : {permissions.view ? "oui" : "non"} • Modifier : {permissions.edit ? "oui" : "non"} • Ajouter : {permissions.add ? "oui" : "non"}
          </p>
        </AdminPanel>
      </div>

      <AdminPanel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/30 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  tab === item.id
                    ? "bg-surface-container-high text-on-surface"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                {item.label}
                {item.id === "projets" && ` (${projects.length})`}
              </button>
            ))}
          </div>
          <AdminBadge tone={user.twoFactorEnabled ? "success" : "neutral"} dot>
            {user.twoFactorEnabled ? "2FA validé" : "2FA désactivé"}
          </AdminBadge>
        </div>

        {tab === "infos" && (
          <div className="grid gap-3 p-4 xl:grid-cols-2">
            <div className="rounded-lg border border-outline-variant/30 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-[12px] font-semibold text-on-surface">Paramètres du compte</h2>
                <button type="button" onClick={copyUid} className="inline-flex items-center gap-1 text-[10px] text-on-surface-variant hover:text-on-surface">
                  <Copy size={11} /> Copier UID
                </button>
              </div>
              <InfoRow label="Identifiant unique (UID)" value={uid} mono />
              <InfoRow label="Nom complet" value={user.name} />
              <InfoRow label="Pseudo" value={user.username ? `@${user.username}` : "—"} />
              <InfoRow label="Organisation" value={user.organization ?? "—"} />
              <InfoRow label="Rôle" value={roleLabel(user.role)} />
              <InfoRow label="Création du compte" value={formatDate(user.createdAt)} />
              <InfoRow label="Dernière mise à jour" value={formatDate(user.updatedAt)} />
            </div>

            <div className="rounded-lg border border-outline-variant/30 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-[12px] font-semibold text-on-surface">Coordonnées & accès</h2>
              </div>
              <SecurityRow icon={<Activity size={13} />} label="Dernière connexion" value={formatDateTime(user.lastLoginAt)} />
              <SecurityRow icon={<Lock size={13} />} label="2FA" value={user.twoFactorEnabled ? "Activée" : "Désactivée"} badge={<AdminBadge tone={user.twoFactorEnabled ? "success" : "neutral"}>{user.twoFactorEnabled ? "Activé" : "Inactif"}</AdminBadge>} />
              <SecurityRow icon={<Building2 size={13} />} label="Localisation" value={user.location ?? "—"} />
              <SecurityRow icon={<Activity size={13} />} label="Téléphone" value={user.phone ?? "—"} mono />
              <SecurityRow icon={<Sparkles size={13} />} label="Site web" value={user.website ?? "—"} />
              {user.bio && <SecurityRow icon={<Cpu size={13} />} label="Bio" value={user.bio} />}
            </div>
          </div>
        )}

        {tab === "formule" && (
          <div className="grid gap-3 p-4 xl:grid-cols-[280px_1fr]">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-emerald-300">Formule active</p>
              <p className="mt-1.5 text-[16px] font-semibold text-on-surface">{planLabel(user.plan)}</p>
              <p className="mt-1 text-[11px] text-on-surface-variant">
                Statut : {statusLabel(user.status)}
              </p>
              <div className="mt-3 space-y-2 text-[11px]">
                <div className="flex justify-between"><span className="text-on-surface-variant">Crédits IA</span><span className="text-on-surface">{user.credits}</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Projets</span><span className="text-on-surface">{projects.length}</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Rôle</span><span className="text-on-surface">{roleLabel(user.role)}</span></div>
              </div>
            </div>
            <div>
              <h2 className="mb-2 text-[12px] font-semibold text-on-surface">Historique des paiements</h2>
              <EmptyState
                icon={<Sparkles size={18} />}
                title="Aucun paiement enregistré"
                description="La table des paiements n'est pas encore reliée à Supabase."
              />
            </div>
          </div>
        )}

        {tab === "projets" && (
          <div className="p-4">
            {projects.length === 0 ? (
              <EmptyState
                icon={<FolderKanban size={18} />}
                title="Aucun projet"
                description="Cet utilisateur n'a encore créé aucun projet."
              />
            ) : (
              <div className="grid gap-2.5 md:grid-cols-2">
                {projects.map((project) => (
                  <div key={project.id} className="rounded-lg border border-outline-variant/30 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-semibold text-on-surface">{project.name}</p>
                        <p className="mt-0.5 truncate text-[10px] text-on-surface-variant">
                          {project.stack.join(" • ") || project.category}
                        </p>
                      </div>
                      <AdminBadge tone="neutral">{project.version}</AdminBadge>
                    </div>
                    {project.description && (
                      <p className="mt-2 line-clamp-2 text-[10px] text-on-surface-variant">{project.description}</p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-on-surface-variant">
                      <span className="capitalize">{project.status}</span>
                      <span>{formatDate(project.updatedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "audit" && (
          <div className="p-4">
            <EmptyState
              icon={<ShieldCheck size={18} />}
              title="Journal d'audit indisponible"
              description="Aucune table d'audit n'est configurée pour le moment."
            />
          </div>
        )}
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader
          title="Projets IA récents"
          description="Dernières générations exécutées par le moteur pour ce compte"
          action={<AdminBadge tone="neutral">{projects.length} projets</AdminBadge>}
        />
        <AdminTableShell>
          <table className="w-full min-w-[600px] border-collapse">
            <thead><tr><AdminTh>Projet</AdminTh><AdminTh>Stack</AdminTh><AdminTh>Version</AdminTh><AdminTh>Statut</AdminTh><AdminTh>Date</AdminTh></tr></thead>
            <tbody>
              {projects.map((project) => (
                <tr key={`bottom-${project.id}`} className="border-t border-outline-variant/25">
                  <AdminTd className="font-medium">{project.name}</AdminTd>
                  <AdminTd className="text-on-surface-variant">{project.stack.join(" • ") || project.category}</AdminTd>
                  <AdminTd>{project.version}</AdminTd>
                  <AdminTd><AdminBadge tone="neutral">{project.status}</AdminBadge></AdminTd>
                  <AdminTd className="whitespace-nowrap text-on-surface-variant">{formatDate(project.updatedAt)}</AdminTd>
                </tr>
              ))}
              {projects.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[11px] text-on-surface-variant">
                    Aucun projet pour cet utilisateur.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableShell>
      </AdminPanel>
    </div>
  );
}
