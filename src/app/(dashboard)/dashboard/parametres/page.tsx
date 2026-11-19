import Link from "next/link";
import { connection } from "next/server";
import { getCurrentProfile, getPermissions, getPreferences, can } from "@/lib/auth";
import { PreferencesForm } from "@/components/dashboard/PreferencesForm";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { displayName, formatDate, planLabel } from "@/lib/format";

export const instant = false;

export const metadata = {
  title: "Paramètres — NETERO",
  description: "Préférences d'affichage et permissions de votre compte NETERO.",
};

export default async function SettingsPage() {
  await connection();
  const profile = await getCurrentProfile();
  const permissions = getPermissions(profile);
  const preferences = getPreferences(profile);
  const rights = [
    { label: "Consulter le workspace", allowed: can(profile, "view") },
    { label: "Modifier les données", allowed: can(profile, "edit") },
    { label: "Ajouter du contenu", allowed: can(profile, "add") },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Workspace / Paramètres"
        title="Préférences & permissions"
        description="Personnalisez l'interface et consultez les droits associés à votre compte."
      />

      <Panel>
        <PanelHeader
          title="Affichage & notifications"
          description="Ces préférences sont enregistrées directement sur votre profil."
        />
        <PreferencesForm preferences={preferences} canEdit={can(profile, "edit")} />
      </Panel>

      <Panel>
        <PanelHeader
          title="Permissions"
          description="Droits actuellement appliqués à votre compte par l'administration."
        />
        <div className="divide-y divide-outline-variant/25 px-5">
          {rights.map((right) => (
            <div key={right.label} className="flex items-center justify-between gap-3 py-2.5">
              <span className="font-label-sm text-[12px] font-medium text-on-surface">{right.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-label-sm text-[10px] font-semibold ${
                  right.allowed
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {right.allowed ? "Autorisé" : "Refusé"}
              </span>
            </div>
          ))}
        </div>
        {profile?.role === "admin" && profile.id && (
          <Link
            href={`/admin/utilisateurs/${profile.id}`}
            className="mx-5 mb-5 inline-flex rounded-lg bg-[#FFD700] px-3 py-2 font-label-sm text-[11px] font-semibold text-[#171717]"
          >
            Gérer les permissions dans l&apos;administration
          </Link>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="Compte" description="Résumé des informations associées à votre profil." />
        <dl className="grid gap-3 px-5 sm:grid-cols-2">
          <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-3">
            <dt className="font-body-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
              Nom affiché
            </dt>
            <dd className="mt-1 font-label-sm text-[12px] font-semibold text-on-surface">
              {displayName(profile)}
            </dd>
          </div>
          <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-3">
            <dt className="font-body-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
              Formule
            </dt>
            <dd className="mt-1 font-label-sm text-[12px] font-semibold text-on-surface">
              {planLabel(profile?.plan)}
            </dd>
          </div>
          <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-3">
            <dt className="font-body-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
              Rôle
            </dt>
            <dd className="mt-1 font-label-sm text-[12px] font-semibold capitalize text-on-surface">
              {profile?.role ?? "user"}
            </dd>
          </div>
          <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-3">
            <dt className="font-body-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
              Crédits IA
            </dt>
            <dd className="mt-1 font-label-sm text-[12px] font-semibold text-on-surface">
              {profile?.credits ?? 0}
            </dd>
          </div>
        </dl>
        <p className="mx-5 mt-3 pb-5 font-body-sm text-[11px] text-on-surface-variant">
          Dernière mise à jour : {formatDate(profile?.updated_at)} · Droits actuels :{" "}
          {Object.entries(permissions)
            .filter(([, value]) => value)
            .map(([key]) => key)
            .join(", ") || "aucun"}
        </p>
      </Panel>
    </div>
  );
}
