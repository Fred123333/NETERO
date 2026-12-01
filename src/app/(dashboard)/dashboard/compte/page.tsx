import { redirect } from "next/navigation";
import { connection } from "next/server";
import { can, getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AvatarUpload, ProfileForm, SecurityForm } from "@/components/dashboard/ProfileForms";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatDate } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const instant = false;

export const metadata = {
  title: "Compte — NETERO",
  description: "Gérez les informations de votre compte NETERO.",
};

const providerLabels: Record<string, string> = {
  github: "GitHub",
  google: "Google",
  email: "Email & mot de passe",
};

export default async function AccountPage() {
  await connection();
  const [profile, supabase] = await Promise.all([getCurrentProfile(), createClient()]);
  if (!profile) redirect("/connexion");

  const { data: authData } = await supabase.auth.getUser();
  const user = authData.user;
  const providers = Array.from(
    new Set([
      ...(user?.app_metadata?.providers ?? []),
      ...(user?.identities?.map((identity) => identity.provider) ?? []),
    ]),
  );
  const canEdit = can(profile, "edit");
  const t = createTranslator(await getLang());

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow={t("Workspace / Compte")}
        title={t("Informations personnelles")}
        description={t("Mettez à jour votre profil, votre avatar et vos paramètres de sécurité.")}
      />

      <Panel>
        <PanelHeader
          title={t("Photo de profil")}
          description={t("PNG ou JPEG, 2 Mo maximum. Visible dans votre workspace.")}
        />
        <div className="p-5">
          <AvatarUpload profile={profile} email={profile.email ?? user?.email ?? null} canEdit={canEdit} />
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title={t("Profil")}
          description={t("Ces informations alimentent votre espace de travail et vos projets.")}
        />
        <div className="p-5">
          <ProfileForm profile={profile} canEdit={canEdit} />
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title={t("Sécurité")}
          description={t("Modifiez votre adresse email ou votre mot de passe.")}
        />
        <div className="p-5">
          <SecurityForm email={profile.email ?? user?.email ?? null} providers={providers} canEdit={canEdit} />
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={t("Fournisseurs de connexion")} description={t("Méthodes associées à votre compte.")} />
        <div className="divide-y divide-outline-variant/25 px-5 pb-5">
          {(providers.length > 0 ? providers : ["email"]).map((provider) => (
            <div key={provider} className="flex items-center justify-between py-2.5">
              <span className="font-label-sm text-[12px] font-medium text-on-surface">
                {t(providerLabels[provider] ?? provider)}
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-label-sm text-[10px] font-semibold text-emerald-400">
                {t("Connecté")}
              </span>
            </div>
          ))}
        </div>
        <p className="px-5 pb-5 font-body-sm text-[11px] text-on-surface-variant">
          {t("Membre depuis {date}", { date: formatDate(profile.created_at) })}
        </p>
      </Panel>
    </div>
  );
}
