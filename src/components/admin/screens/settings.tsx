"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  ExternalLink,
  Globe2,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Save,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import type { Profiles } from "@/lib/auth";
import type { AdminApiKeyInfo, AdminSettings } from "@/lib/data/platform";
import type { AdminActionState } from "@/app/admin/actions";
import {
  createAdminApiKey,
  revokeAdminApiKey,
  saveAdminProfile,
  saveAdminSettings,
} from "@/app/admin/actions";
import { formatDateTime } from "@/lib/format";
import {
  AdminBadge,
  AdminButton,
  AdminInput,
  AdminPageHeader,
  AdminPanel,
  AdminPanelHeader,
  AdminSelect,
  AdminTabs,
  FieldLabel,
} from "@/components/admin/ui";

type TabId = "general" | "securite" | "alertes" | "api";

type AdminSettingsScreenProps = {
  profile: Profiles | null;
  settings: AdminSettings;
  apiKey: AdminApiKeyInfo | null;
  apiKeyId: string | null;
};

const initialState: AdminActionState = { ok: false, message: "" };
const timezones = ["Europe/Paris (CET)", "Europe/London (GMT)", "America/New_York (EST)", "UTC"];
const sessionOptions = ["1 heure", "4 heures", "8 heures", "24 heures"];

function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return value.slice(0, 2).toUpperCase() || "AD";
}

function Toggle({
  label,
  hint,
  name,
  checked,
}: {
  label: string;
  hint: string;
  name: string;
  checked: boolean;
}) {
  const [enabled, setEnabled] = useState(checked);
  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-outline-variant/25 py-3 last:border-0">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-on-surface">{label}</p>
          <p className="mt-0.5 text-[10px] text-on-surface-variant">{hint}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={label}
          onClick={() => setEnabled((value) => !value)}
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${enabled ? "bg-emerald-500" : "bg-outline-variant/50"}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${enabled ? "left-[17px]" : "left-0.5"}`} />
        </button>
      </div>
      <input type="hidden" name={name} value={enabled ? "on" : "off"} />
    </>
  );
}

export function AdminSettingsScreen({ profile, settings, apiKey, apiKeyId }: AdminSettingsScreenProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [tab, setTab] = useState<TabId>("general");
  const [profileKey, setProfileKey] = useState(0);
  const [formKey, setFormKey] = useState(0);
  const [newKey, setNewKey] = useState<string | null>(null);

  const displayName = profile?.full_name || profile?.email || "Administrateur";
  const displayEmail = profile?.email ?? "";

  async function saveProfile(formData: FormData) {
    setProfileSaving(true);
    setProfileError("");
    const result = await saveAdminProfile(initialState, formData);
    setProfileSaving(false);
    if (!result.ok) {
      setProfileError(result.message);
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    setProfileKey((value) => value + 1);
    router.refresh();
  }

  async function saveSettings(formData: FormData) {
    setSettingsSaving(true);
    setSettingsError("");
    const result = await saveAdminSettings(initialState, formData);
    setSettingsSaving(false);
    if (!result.ok) {
      setSettingsError(result.message);
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    router.refresh();
  }

  function cancelChanges() {
    setFormKey((value) => value + 1);
    setProfileKey((value) => value + 1);
    setProfileError("");
    setSettingsError("");
    toast.message("Modifications annulées");
  }

  function refreshData() {
    startTransition(() => {
      router.refresh();
      toast.success("Paramètres actualisés");
    });
  }

  function generateKey() {
    startTransition(async () => {
      const result = await createAdminApiKey();
      if (result.ok) {
        setNewKey(result.value ?? null);
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function revokeKey() {
    if (!apiKeyId) {
      toast.error("Aucune clé active à révoquer.");
      return;
    }
    startTransition(async () => {
      const result = await revokeAdminApiKey(apiKeyId);
      if (result.ok) {
        setNewKey(null);
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function copyKey(value: string) {
    navigator.clipboard?.writeText(value);
    toast.success("Clé copiée");
  }

  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <AdminPageHeader
        eyebrow="Console système › Configuration globale"
        title="Paramètres"
        description="Compte administrateur, identité de la plateforme, politiques de sécurité, alertes et accès programmatiques enregistrés dans la base de données."
        actions={
          <>
            <AdminButton onClick={cancelChanges}>Annuler</AdminButton>
            <AdminButton onClick={refreshData} disabled={isPending}>
              <RefreshCw size={13} className={isPending ? "animate-spin" : undefined} /> Actualiser
            </AdminButton>
          </>
        }
      />

      <AdminPanel>
        <AdminPanelHeader
          title="Profil administrateur"
          description="Compte connecté à la console d'administration"
          icon={<UserCog size={15} />}
          action={
            <AdminBadge tone={profile?.role === "admin" ? "success" : "neutral"}>
              {profile?.role === "admin" ? "Admin" : profile?.role ?? "—"}
            </AdminBadge>
          }
        />
        <form key={profileKey} id="profile-form" action={saveProfile} className="flex flex-col gap-3 px-4 pb-4 sm:flex-row sm:items-center">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-[17px] font-bold text-emerald-300">
            {initials(displayName)}
          </span>
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <FieldLabel>Nom affiché</FieldLabel>
              <AdminInput name="fullName" required defaultValue={profile?.full_name ?? ""} placeholder="Nom de l'administrateur" />
            </label>
            <label className="space-y-1">
              <FieldLabel>Email</FieldLabel>
              <AdminInput name="email" type="email" readOnly defaultValue={displayEmail} placeholder="admin@exemple.com" />
            </label>
          </div>
          <AdminButton type="submit" form="profile-form" variant="primary" disabled={profileSaving}>
            <Save size={13} /> {profileSaving ? "Enregistrement…" : "Enregistrer le profil"}
          </AdminButton>
          {profileError && (
            <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300 sm:col-span-2">
              {profileError}
            </p>
          )}
        </form>
      </AdminPanel>

      <form key={formKey} id="settings-form" action={saveSettings} className="space-y-4">
        <AdminTabs
          tabs={[
            { value: "general" as TabId, label: "Général" },
            { value: "securite" as TabId, label: "Sécurité" },
            { value: "alertes" as TabId, label: "Alertes" },
            { value: "api" as TabId, label: "API & intégrations" },
          ]}
          value={tab}
          onChange={setTab}
        />

        <div hidden={tab !== "general"}>
          <AdminPanel>
            <AdminPanelHeader title="Identité de la plateforme" description="Informations utilisées dans les emails et documents générés" icon={<Globe2 size={15} />} />
            <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
              <label className="space-y-1">
                <FieldLabel>Nom de la plateforme</FieldLabel>
                <AdminInput name="platformName" defaultValue={settings.platformName} />
              </label>
              <label className="space-y-1">
                <FieldLabel>URL publique</FieldLabel>
                <AdminInput name="platformUrl" defaultValue={settings.platformUrl} placeholder="https://app.netero.dev" />
              </label>
              <label className="space-y-1">
                <FieldLabel>Email de support</FieldLabel>
                <AdminInput name="supportEmail" type="email" defaultValue={settings.supportEmail} />
              </label>
              <label className="space-y-1">
                <FieldLabel>Fuseau horaire par défaut</FieldLabel>
                <AdminSelect className="h-9 w-full" name="timezone" defaultValue={settings.timezone}>
                  {timezones.map((item) => <option key={item} value={item}>{item}</option>)}
                </AdminSelect>
              </label>
            </div>
            <div className="px-4 pb-4">
              <Toggle
                name="maintenance"
                label="Mode maintenance"
                hint="Bloque les nouvelles générations et affiche une page d'information aux clients."
                  checked={settings.maintenance}
                />
            </div>
            <div className="flex justify-end border-t border-outline-variant/30 px-4 py-3">
              <AdminButton type="submit" variant="primary" disabled={settingsSaving}>
                <Save size={13} /> {settingsSaving ? "Enregistrement…" : "Enregistrer les paramètres"}
              </AdminButton>
            </div>
            {settingsError && (
              <p role="alert" className="mx-4 mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                {settingsError}
              </p>
            )}
          </AdminPanel>
        </div>

        <div hidden={tab !== "securite"}>
          <>
            <AdminPanel>
              <AdminPanelHeader title="Politiques d'accès" description="Contrôles appliqués à l'ensemble des comptes" icon={<ShieldCheck size={15} />} />
              <div className="px-4 pb-4">
                <Toggle
                  name="require2fa"
                  label="Exiger la 2FA pour tous les comptes"
                  hint="Les utilisateurs sans TOTP seront bloqués à la prochaine connexion."
                  checked={settings.require2fa}
                />
                <Toggle
                  name="ssoEnforced"
                  label="Forcer le SSO entreprise"
                  hint="Délègue l'authentification au fournisseur SAML des organisations."
                  checked={settings.ssoEnforced}
                />
              </div>
            </AdminPanel>

            <AdminPanel>
              <AdminPanelHeader title="Sessions & réseau" description="Durcissement de la passerelle d'administration" icon={<Lock size={15} />} />
              <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <FieldLabel>Expiration de session</FieldLabel>
                  <AdminSelect className="h-9 w-full" name="sessionTimeout" defaultValue={settings.sessionTimeout}>
                    {sessionOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </AdminSelect>
                </label>
                <label className="space-y-1">
                  <FieldLabel>Liste d’IP autorisées (CIDR)</FieldLabel>
                  <AdminInput name="ipAllowlist" defaultValue={settings.ipAllowlist} placeholder="194.254.12.0/24" />
                </label>
              </div>
              <div className="px-4 pb-4">
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-2.5 text-[10px] text-emerald-200">
                  <ShieldCheck size={13} className="mt-0.5 shrink-0" />
                  Paramètres de session et de réseau actuellement enregistrés : {sessionOptions.includes(settings.sessionTimeout) ? settings.sessionTimeout : "personnalisé"} • {settings.ipAllowlist || "aucune restriction enregistrée"}.
                </div>
              </div>
              <div className="flex justify-end border-t border-outline-variant/30 px-4 py-3">
                <AdminButton type="submit" variant="primary" disabled={settingsSaving}>
                  <Save size={13} /> {settingsSaving ? "Enregistrement…" : "Enregistrer la sécurité"}
                </AdminButton>
              </div>
            </AdminPanel>
          </>
        </div>

        <div hidden={tab !== "alertes"}>
          <AdminPanel>
            <AdminPanelHeader
              title="Préférences de notification"
              description={`Catégories enregistrées pour ${displayEmail || "le compte administrateur"}`}
              icon={<Mail size={15} />}
            />
            <div className="px-4 pb-4">
              <Toggle
                name="alertSecurity"
                label="Alertes de sécurité critiques"
                hint="Connexions suspectes, échecs 2FA, changements de rôle."
                  checked={settings.alerts.security}
                />
              <Toggle
                name="alertPayments"
                label="Paiements & litiges"
                hint="Nouveaux paiements, échecs Stripe, contestations de carte."
                  checked={settings.alerts.payments}
                />
              <Toggle
                name="alertAi"
                label="Anomalies du moteur IA"
                hint="Dépassements de latence, erreurs de pipeline, bascules de fallback."
                  checked={settings.alerts.ai}
                />
              <Toggle
                name="alertWeekly"
                label="Rapport hebdomadaire"
                hint="Synthèse des KPI et de la performance infrastructure chaque lundi."
                  checked={settings.alerts.weekly}
                />
              <Toggle
                name="alertMarketing"
                label="Communications produit"
                hint="Annonces de nouveaux boilerplates et versions du moteur."
                  checked={settings.alerts.marketing}
                />
            </div>
            <div className="flex justify-end border-t border-outline-variant/30 px-4 py-3">
              <AdminButton type="submit" variant="primary" disabled={settingsSaving}>
                <Save size={13} /> {settingsSaving ? "Enregistrement…" : "Enregistrer les alertes"}
              </AdminButton>
            </div>
          </AdminPanel>
        </div>

        <div hidden={tab !== "api"}>
          <>
            <AdminPanel>
              <AdminPanelHeader
                title="Clé API secrète"
                description="Clé active du compte administrateur, utilisée par la CLI et les intégrations server-to-server"
                icon={<KeyRound size={15} />}
                action={<AdminBadge tone={apiKey ? "success" : "neutral"} dot>{apiKey ? "Active" : "Aucune clé"}</AdminBadge>}
              />
              <div className="px-4 pb-4">
                <div className="flex items-center gap-2 rounded-lg border border-outline-variant/35 bg-surface-container-lowest px-3 py-2">
                  <code className="flex-1 truncate font-mono text-[11px] text-emerald-300">
                    {newKey ?? apiKey?.prefix ?? "Aucune clé active"}
                  </code>
                  {(newKey || apiKey?.prefix) && (
                    <button
                      type="button"
                      onClick={() => copyKey(newKey ?? apiKey?.prefix ?? "")}
                      aria-label="Copier la clé"
                      className="text-on-surface-variant hover:text-on-surface"
                    >
                      <Copy size={13} />
                    </button>
                  )}
                </div>
                {apiKey && (
                  <p className="mt-2 text-[10px] text-on-surface-variant">
                    Créée le {formatDateTime(apiKey.createdAt)} • dernière utilisation {apiKey.lastUsedAt ? formatDateTime(apiKey.lastUsedAt) : "jamais"}
                  </p>
                )}
                {newKey && (
                  <p className="mt-2 text-[10px] text-amber-300">Copiez cette clé maintenant : elle ne sera plus affichée après actualisation.</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <AdminButton size="sm" onClick={generateKey} disabled={isPending}>
                    <RefreshCw size={12} className={isPending ? "animate-spin" : undefined} /> {apiKey ? "Régénérer la clé" : "Générer une clé"}
                  </AdminButton>
                  <AdminButton size="sm" variant="danger" onClick={revokeKey} disabled={!apiKeyId || isPending}>
                    Révoquer la clé
                  </AdminButton>
                  {newKey && <AdminButton size="sm" onClick={() => setNewKey(null)}>J’ai copié la clé</AdminButton>}
                </div>
              </div>
            </AdminPanel>

            <AdminPanel>
              <AdminPanelHeader title="Raccourcis de configuration" description="Sections liées aux intégrations de la console" />
              <div className="space-y-2 px-4 pb-4">
                {[
                  { href: "/admin/paiements", label: "Paiements & litiges", detail: "Vérifier les flux Stripe enregistrés" },
                  { href: "/admin/boilerplates", label: "Boilerplates", detail: "Gérer les dépôts synchronisés" },
                  { href: "/admin/moteur-ia", label: "Moteur IA", detail: "Configurer les modèles d'inférence" },
                  { href: "/admin/notifications", label: "Notifications", detail: "Consulter le journal des alertes" },
                ].map((item) => (
                  <Link key={item.href} href={item.href}>
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant/30 px-3 py-2.5 hover:border-outline-variant/40 hover:bg-surface-container-lowest">
                      <div>
                        <p className="text-[11px] font-medium text-on-surface">{item.label}</p>
                        <p className="text-[10px] text-on-surface-variant">{item.detail}</p>
                      </div>
                      <ExternalLink size={13} className="shrink-0 text-on-surface-variant" />
                    </div>
                  </Link>
                ))}
              </div>
            </AdminPanel>
          </>
        </div>
      </form>
    </div>
  );
}
