import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  BrainCircuit,
  Check,
  Cpu,
  Database,
  Globe,
  History,
  KeyRound,
  Palette,
  ShieldCheck,
  Sparkles,
  Store,
  Terminal,
  Zap,
} from "lucide-react";
import { PageHeader, Panel, PanelHeader, StatusPill } from "@/components/dashboard/ui";
import { createGenerationRun } from "@/app/admin/actions";
import { getCurrentProfile, requireUser } from "@/lib/auth";
import { getUserRuns } from "@/lib/data/platform";
import { getUserProjects } from "@/lib/data/user";
import { planLabel } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { connection } from "next/server";

export const instant = false;
export const metadata: Metadata = {
  title: "Générateur IA — NETERO",
};

const steps = [
  { step: "01", title: "Spécification & prompt", state: "done" },
  { step: "02", title: "Architecture & paramètres", state: "active" },
  { step: "03", title: "Génération & historique", state: "todo" },
];

const architectures = [
  {
    title: "SaaS B2B Multi-Tenant",
    description: "Organisations isolées, facturation récurrente et rôles avancés.",
    icon: Boxes,
  },
  {
    title: "E-commerce Headless",
    description: "Catalogue, panier persistant et paiements Stripe Connect.",
    icon: Store,
  },
  {
    title: "IA & Copilote Agentic",
    description: "Streaming LLM, RAG vectoriel et orchestration d'agents.",
    icon: BrainCircuit,
  },
  {
    title: "API & Micro-services",
    description: "Passerelle Edge, rate limiting et documentation OpenAPI.",
    icon: Globe,
  },
];

const stackRows = [
  { label: "Framework Core", value: "Next.js App Router", icon: Cpu },
  { label: "Base de données & ORM", value: "PostgreSQL + Prisma ORM", icon: Database },
  { label: "Passerelle de paiement", value: "Stripe Billing (abonnements)", icon: KeyRound },
  { label: "Authentification", value: "Supabase Auth", icon: ShieldCheck },
  { label: "Styling & UI", value: "Tailwind CSS", icon: Palette },
  { label: "Emails transactionnels", value: "Resend + React Email", icon: Terminal },
];

const modules = [
  { label: "RBAC & permissions granulaires", enabled: true },
  { label: "Mode sombre / clair persistant", enabled: true },
  { label: "RAG vectoriel (pgvector)", enabled: true },
  { label: "Webhooks Stripe signés", enabled: true },
  { label: "Analytics temps réel", enabled: false },
  { label: "Support multi-langue (i18n)", enabled: false },
];

function Toggle({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
        enabled ? "justify-end bg-[#FFD700]" : "justify-start bg-surface-container-highest"
      }`}
    >
      <span className={`h-4 w-4 rounded-full ${enabled ? "bg-surface" : "bg-on-surface-variant"}`} />
    </span>
  );
}

async function generateAction(formData: FormData) {
  "use server";
  const prompt = String(formData.get("prompt") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const result = await createGenerationRun(prompt, projectId || null);
  if (!result.ok) {
    redirect(`/dashboard/generateur?error=${encodeURIComponent(result.message)}`);
  }
  redirect("/dashboard/historique");
}

export default async function GenerateurPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  await connection();
  const user = await requireUser();
  const t = createTranslator(await getLang());
  const [profile, projects, runs, params] = await Promise.all([
    getCurrentProfile(),
    getUserProjects(),
    getUserRuns(user.id),
    searchParams,
  ]);
  const error = typeof params.error === "string" ? params.error : "";
  const credits = profile?.credits ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow={t("Pipeline de création • Stage 02 / 03")}
        title={t("Configuration du projet IA")}
        description={t("Décrivez le projet à générer, choisissez une architecture et associez-le à l'un de vos projets. La génération est enregistrée dans votre historique.")}
        actions={
          <StatusPill tone="success">
            <Sparkles size={11} />
            {t("Moteur NETERO")}
          </StatusPill>
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {steps.map((s) => (
          <div
            key={s.step}
            className={`flex items-center gap-3 rounded-xl border p-3 ${
              s.state === "active"
                ? "border-[#FFD700]/35 bg-[#FFD700]/5"
                : "border-outline-variant/20 bg-surface-container"
            }`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-headline-sm text-sm font-bold ${
                s.state === "done"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : s.state === "active"
                    ? "bg-[#FFD700]/15 text-primary-text"
                    : "bg-surface-container-highest text-on-surface-variant"
              }`}
            >
              {s.state === "done" ? <Check size={16} /> : s.step}
            </span>
            <div className="min-w-0">
              <p className="font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                {t("Étape {step}", { step: s.step })}
              </p>
              <p
                className={`truncate font-label-md text-[13px] font-semibold ${
                  s.state === "todo" ? "text-on-surface-variant" : "text-on-surface"
                }`}
              >
                {t(s.title)}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <form action={generateAction} className="space-y-4 lg:col-span-2">
          <Panel>
            <PanelHeader
              title={t("01 — Spécification du projet")}
              description={t("Votre prompt et le projet auquel rattacher la génération.")}
              icon={<Sparkles size={18} />}
            />
            <div className="space-y-4 p-5">
              <label className="block">
                <span className="mb-1.5 block font-label-sm text-[11px] font-semibold text-on-surface-variant">
                  {t("Prompt de génération")}
                </span>
                <textarea
                  name="prompt"
                  rows={4}
                  required
                  placeholder={t("Décrivez l'application à générer : fonctionnalités, données, intégrations...")}
                  className="w-full resize-none rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2.5 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-[#FFD700]/50 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block font-label-sm text-[11px] font-semibold text-on-surface-variant">
                  {t("Projet associé")}
                </span>
                <select
                  name="projectId"
                  defaultValue=""
                  className="w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2.5 font-body-sm text-[12px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none"
                >
                  <option value="">{t("Aucun projet")}</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              {projects.length === 0 && (
                <p className="font-body-sm text-[11px] text-on-surface-variant">
                  {t("Aucun projet enregistré.")}{" "}
                  <Link href="/dashboard/projets" className="font-semibold text-primary-text hover:underline">
                    {t("Ajoutez-en un depuis la gestion des projets")}
                  </Link>
                  .
                </p>
              )}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("02 — Type d'architecture")}
              description={t("Les patterns disponibles du moteur de génération.")}
              icon={<Boxes size={18} />}
            />
            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
              {architectures.map((architecture) => {
                const Icon = architecture.icon;
                return (
                  <div key={architecture.title} className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high text-primary-text">
                        <Icon size={17} />
                      </span>
                    </div>
                    <h3 className="mt-3 font-label-md text-[13px] font-bold text-on-surface">
                      {t(architecture.title)}
                    </h3>
                    <p className="mt-1 font-body-sm text-[11px] leading-relaxed text-on-surface-variant">
                      {t(architecture.description)}
                    </p>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("03 — Stack & technologies")}
              description={t("Briques utilisées par le moteur pour la génération.")}
              icon={<Cpu size={18} />}
            />
            <div className="divide-y divide-outline-variant/15">
              {stackRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="flex items-center gap-2 font-body-sm text-[12px] text-on-surface-variant">
                      <Icon size={14} className="text-primary-text" />
                      {t(row.label)}
                    </span>
                    <span className="font-code text-[11px] text-on-surface sm:text-right">{row.value}</span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("04 — Modules additionnels")}
              description={t("Fonctionnalités prises en charge par le moteur.")}
              icon={<Zap size={18} />}
            />
            <div className="divide-y divide-outline-variant/15">
              {modules.map((module) => (
                <div key={module.label} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="font-body-sm text-[12px] text-on-surface">{t(module.label)}</span>
                  <Toggle enabled={module.enabled} />
                </div>
              ))}
            </div>
          </Panel>

          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-outline-variant/20 bg-surface-container px-5 py-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 font-label-sm text-[12px] font-medium text-on-surface-variant transition-colors hover:text-on-surface cursor-pointer"
            >
              <ArrowLeft size={14} />
              {t("Retour au tableau de bord")}
            </Link>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FFD700] px-5 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 sm:w-auto cursor-pointer"
            >
              <Sparkles size={16} />
              {t("Lancer la génération IA")}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          {error && (
            <Panel className="border-red-500/30 bg-red-500/5">
              <div className="p-5">
                <p className="font-label-md text-[13px] font-bold text-red-400">{t("Génération impossible")}</p>
                <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">{error}</p>
              </div>
            </Panel>
          )}

          <Panel className="border-[#FFD700]/25">
            <PanelHeader
              title={t("Votre compte")}
              description={t("Informations enregistrées sur votre profil.")}
              icon={<Terminal size={18} />}
            />
            <div className="space-y-2 p-5">
              {[
                { key: "PLAN", value: t(planLabel(profile?.plan)) },
                { key: "CREDITS", value: String(credits) },
                { key: "PROJETS", value: String(projects.length) },
                { key: "GENERATIONS", value: String(runs.length) },
              ].map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-outline-variant/20 bg-surface-container-lowest px-2.5 py-1.5"
                >
                  <span className="font-code text-[10px] text-primary-text">{row.key}</span>
                  <span className="truncate font-code text-[10px] text-on-surface-variant">{row.value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={t("Historique des générations")} icon={<History size={18} />} />
            <div className="p-5">
              <p className="font-body-sm text-[12px] text-on-surface-variant">
                {t("{count} exécution(s) enregistrée(s) sur votre compte.", { count: runs.length })}
              </p>
              <Link
                href="/dashboard/historique"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
              >
                {t("Consulter l'historique")}
                <ArrowRight size={13} />
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
