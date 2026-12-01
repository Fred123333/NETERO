import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyHint, PageHeader, Panel, PanelHeader, StatTile, StatusPill } from "@/components/dashboard/ui";
import { createUserApiKey, revokeUserApiKey } from "@/app/admin/actions";
import { getCurrentProfile, requireUser } from "@/lib/auth";
import { getUserApiKeys } from "@/lib/data/platform";
import { cliId, formatDate, formatDateTime, planLabel } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const instant = false;

export const metadata: Metadata = {
  title: "API & CLI v2.4 — NETERO",
};

const commands = [
  { cmd: "netero login", description: "Authentifie la CLI via votre clé API." },
  { cmd: "netero clone <slug>", description: "Clone un boilerplate du catalogue." },
  { cmd: "netero generate", description: "Lance une génération IA depuis le prompt courant." },
  { cmd: "netero deploy", description: "Déploie le projet en production." },
  { cmd: "netero sync", description: "Synchronise le workspace local et les crédits." },
];

const snippets = [
  {
    label: "cURL",
    code: `curl https://api.netero.dev/v1/generations \\
  -H "Authorization: Bearer $NETERO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"template":"saas-ai-copilot","name":"my-app"}'`,
  },
  {
    label: "JavaScript",
    code: `import { Netero } from "@netero/sdk";

const netero = new Netero({ apiKey: process.env.NETERO_API_KEY });

const job = await netero.generations.create({
  template: "saas-ai-copilot",
  name: "my-app",
});`,
  },
  {
    label: "Python",
    code: `import os
from netero import Netero

client = Netero(api_key=os.environ["NETERO_API_KEY"])

job = client.generations.create(
    template="saas-ai-copilot",
    name="my-app",
)`,
  },
];

const scopes = [
  "generations:write",
  "boilerplates:read",
  "projects:read",
  "deployments:write",
  "webhooks:manage",
];

async function createKeyAction(formData: FormData) {
  "use server";
  const name = String(formData.get("name") ?? "").trim();
  await createUserApiKey(name);
  redirect("/dashboard/cli?created=1");
}

async function revokeKeyAction(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await revokeUserApiKey(id);
  redirect("/dashboard/cli?revoked=1");
}

export default async function CliPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; revoked?: string }>;
}) {
  await connection();
  const user = await requireUser();
  const t = createTranslator(await getLang());
  const [profile, apiKeys, params] = await Promise.all([
    getCurrentProfile(),
    getUserApiKeys(user.id),
    searchParams,
  ]);

  const activeKeys = apiKeys.filter((key) => !key.revoked);
  const revokedKeys = apiKeys.filter((key) => key.revoked);
  const currentKey = activeKeys[0];
  const identifier = cliId(profile?.id ?? user.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow={t("Workspace / Intégrations / API & CLI")}
        title="API & CLI v2.4"
        description={t("Automatisez vos générations, clones et déploiements depuis votre terminal ou vos pipelines CI/CD. Gérez les clés enregistrées sur votre compte.")}
        actions={
          <>
            {params.created === "1" && (
              <StatusPill tone="success">{t("Clé créée et enregistrée")}</StatusPill>
            )}
            {params.revoked === "1" && (
              <StatusPill tone="warning">{t("Clé révoquée")}</StatusPill>
            )}
            <StatusPill tone={activeKeys.length > 0 ? "success" : "warning"}>
              {t("{count} clé(s) active(s)", { count: activeKeys.length })}
            </StatusPill>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile
          label={t("Clés actives")}
          value={String(activeKeys.length)}
          hint={t("utilisables avec la CLI")}
          icon={<KeyRound size={16} />}
          accent
        />
        <StatTile
          label={t("Clés révoquées")}
          value={String(revokedKeys.length)}
          hint={t("plus autorisées")}
          icon={<Lock size={16} />}
        />
        <StatTile label={t("Identifiant CLI")} value={identifier} hint={t("votre compte")} icon={<Terminal size={16} />} />
        <StatTile
          label={t("Formule")}
          value={t(planLabel(profile?.plan))}
          hint={`${profile?.credits ?? 0} ${t("crédits disponibles")}`}
          icon={<Zap size={16} />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel>
            <PanelHeader
              title={t("Connexion CLI")}
              description={t("Utilisez votre identifiant et votre clé API enregistrée.")}
              icon={<Terminal size={18} />}
              action={
                <StatusPill tone={activeKeys.length > 0 ? "success" : "warning"}>
                  {activeKeys.length > 0 ? t("Clé disponible") : t("Aucune clé")}
                </StatusPill>
              }
            />
            <div className="p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-3">
                  <div className="font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                    {t("Identifiant CLI")}
                  </div>
                  <div className="mt-1.5 truncate font-code text-[11px] text-on-surface">{identifier}</div>
                </div>
                <div className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-3">
                  <div className="font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                    {t("Clé active")}
                  </div>
                  <div className="mt-1.5 truncate font-code text-[11px] text-on-surface">
                    {currentKey?.prefix ?? "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-3">
                  <div className="font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                    {t("Créée le")}
                  </div>
                  <div className="mt-1.5 font-code text-[11px] text-on-surface">
                    {currentKey ? formatDate(currentKey.createdAt) : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-3">
                  <div className="font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                    {t("Dernière utilisation")}
                  </div>
                  <div className="mt-1.5 font-code text-[11px] text-on-surface">
                    {currentKey?.lastUsedAt ? formatDateTime(currentKey.lastUsedAt) : "—"}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CopyButton text="npm install -g @netero/cli" label={t("Installer la CLI :")} />
                <CopyButton text="netero login" label={t("S'authentifier :")} />
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("Démarrage rapide API")}
              description="Base URL : https://api.netero.dev/v1"
              icon={<Code2 size={18} />}
              action={<StatusPill tone="info">REST + JSON</StatusPill>}
            />
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap gap-2">
                {snippets.map((snippet, index) => (
                  <span
                    key={snippet.label}
                    className={
                      index === 0
                        ? "rounded-lg bg-[#FFD700]/10 px-3 py-1.5 font-label-sm text-[11px] font-semibold text-primary-text"
                        : "rounded-lg px-3 py-1.5 font-label-sm text-[11px] font-medium text-on-surface-variant"
                    }
                  >
                    {snippet.label}
                  </span>
                ))}
              </div>
              <pre className="overflow-x-auto rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-4 font-code text-[11px] leading-relaxed text-on-surface-variant">
                <code>{snippets[0].code}</code>
              </pre>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CopyButton
                  text={currentKey?.prefix ?? ""}
                  label={currentKey ? t("Préfixe de votre clé active :") : t("Aucune clé active :")}
                />
                <CopyButton text={snippets[0].code} label={t("Copier l'exemple cURL :")} />
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("Clés API")}
              description={t("Créez une clé pour votre CLI puis révoquez celles qui ne sont plus utilisées.")}
              icon={<KeyRound size={18} />}
              action={
                <StatusPill tone="neutral">
                  {t("{count} clé(s)", { count: apiKeys.length })}
                </StatusPill>
              }
            />
            <form action={createKeyAction} className="flex flex-wrap items-end gap-3 border-b border-outline-variant/20 p-5">
              <label className="min-w-48 flex-1">
                <span className="mb-1.5 block font-label-sm text-[11px] font-semibold text-on-surface-variant">
                  {t("Nom de la nouvelle clé")}
                </span>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Production, CI, local..."
                  className="w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-body-sm text-[12px] text-on-surface placeholder:text-on-surface-variant/60 focus:border-[#FFD700]/50 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD700] px-3 py-2 font-label-sm text-[11px] font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 cursor-pointer"
              >
                <Plus size={13} />
                {t("Générer une clé")}
              </button>
            </form>
            {apiKeys.length === 0 ? (
              <EmptyHint>{t("Aucune clé API enregistrée sur votre compte.")}</EmptyHint>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-outline-variant/20 font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                      <th className="px-5 py-2.5 font-semibold">{t("Nom")}</th>
                      <th className="px-5 py-2.5 font-semibold">{t("Préfixe")}</th>
                      <th className="hidden px-5 py-2.5 font-semibold md:table-cell">{t("Créée le")}</th>
                      <th className="hidden px-5 py-2.5 font-semibold lg:table-cell">{t("Dernière utilisation")}</th>
                      <th className="px-5 py-2.5 font-semibold">{t("Statut")}</th>
                      <th className="px-5 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15">
                    {apiKeys.map((key) => (
                      <tr key={key.id} className="font-body-sm text-[12px]">
                        <td className="whitespace-nowrap px-5 py-3 font-semibold text-on-surface">
                          {key.name}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 font-code text-[10px] text-on-surface-variant">
                          {key.prefix}
                        </td>
                        <td className="hidden whitespace-nowrap px-5 py-3 text-on-surface-variant md:table-cell">
                          {formatDate(key.createdAt)}
                        </td>
                        <td className="hidden whitespace-nowrap px-5 py-3 text-on-surface-variant lg:table-cell">
                          {key.lastUsedAt ? formatDateTime(key.lastUsedAt) : "—"}
                        </td>
                        <td className="px-5 py-3">
                          <StatusPill tone={key.revoked ? "neutral" : "success"}>
                            {key.revoked ? t("Révoquée") : t("Active")}
                          </StatusPill>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end">
                            <form action={revokeKeyAction}>
                              <input type="hidden" name="id" value={key.id} />
                              <button
                                type="submit"
                                disabled={key.revoked}
                                aria-label={t("Révoquer la clé {name}", { name: key.name })}
                                className="rounded-lg border border-outline-variant/30 p-1.5 text-on-surface-variant transition-colors hover:border-red-500/40 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex items-center gap-2 border-t border-outline-variant/20 px-5 py-3 font-body-sm text-[11px] text-on-surface-variant">
              <Lock size={13} className="text-emerald-400" />
              {t("Ne partagez jamais votre clé dans un dépôt public. Utilisez une variable d'environnement.")}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title={t("Identifiants du compte")} icon={<Activity size={18} />} />
            <div className="divide-y divide-outline-variant/15">
              {[
                { label: t("Identifiant CLI"), value: identifier },
                { label: t("Formule"), value: t(planLabel(profile?.plan)) },
                { label: t("Crédits"), value: String(profile?.credits ?? 0) },
                { label: t("Membre depuis"), value: formatDate(profile?.created_at) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <span className="font-body-sm text-[11px] text-on-surface-variant">{row.label}</span>
                  <span className="truncate font-code text-[10px] text-on-surface">{row.value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={t("Scopes & permissions")} icon={<ShieldCheck size={18} />} />
            <ul className="space-y-2.5 p-5">
              {scopes.map((scope) => (
                <li key={scope} className="flex items-center gap-2 font-code text-[11px] text-on-surface-variant">
                  <CheckCircle2 size={13} className="shrink-0 text-emerald-400" />
                  {scope}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <PanelHeader title={t("Commandes CLI")} icon={<Terminal size={18} />} />
            <div className="divide-y divide-outline-variant/15">
              {commands.map((command) => (
                <div key={command.cmd} className="px-5 py-2.5">
                  <div className="font-code text-[11px] font-semibold text-primary-text">{command.cmd}</div>
                  <div className="mt-0.5 font-body-sm text-[10px] text-on-surface-variant">
                    {t(command.description)}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={t("Documentation")} icon={<BookOpen size={18} />} />
            <div className="divide-y divide-outline-variant/15">
              {["Guide de démarrage CLI", "Référence de l'API REST", "Exemples & SDK", "Changelog v2.4"].map(
                (doc) => (
                  <div
                    key={doc}
                    className="flex items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-surface-container-high"
                  >
                    <span className="font-body-sm text-[12px] text-on-surface">{t(doc)}</span>
                    <ExternalLink size={12} className="text-on-surface-variant" />
                  </div>
                )
              )}
            </div>
            <Link
              href="/dashboard/historique"
              className="flex items-center justify-between border-t border-outline-variant/20 px-5 py-3 font-body-sm text-[12px] font-semibold text-primary-text transition-colors hover:bg-surface-container-high"
            >
              {t("Voir mes exécutions")}
              <ArrowRight size={13} />
            </Link>
          </Panel>
        </div>
      </div>
    </div>
  );
}
