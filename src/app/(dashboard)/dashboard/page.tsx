import Link from "next/link";
import { connection } from "next/server";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Clock,
  Cpu,
  FolderKanban,
  GitBranch,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { getCurrentProfile, requireUser, can } from "@/lib/auth";
import { getUserRuns } from "@/lib/data/platform";
import { getUserProjects } from "@/lib/data/user";
import { displayName, formatDate, formatDateTime, planLabel } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

const toneClasses: Record<string, string> = {
  success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
  warning: "bg-[#FFD700]/10 text-primary-text border-[#FFD700]/25",
  info: "bg-sky-500/10 text-sky-400 border-sky-500/25",
  neutral: "bg-surface-container-high text-on-surface-variant border-outline-variant/30",
  danger: "bg-red-500/10 text-red-400 border-red-500/25",
};

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const user = await requireUser();
  const [profile, allProjects, runs] = await Promise.all([
    getCurrentProfile(),
    getUserProjects(),
    getUserRuns(user.id),
  ]);

  const t = createTranslator(await getLang());
  const credits = profile?.credits ?? 0;
  const firstName = displayName(profile).split(" ")[0];
  const allowed = can(profile, "view");
  const projects = allProjects.slice(0, 3);
  const recentRuns = runs.slice(0, 3);

  const stats = [
    {
      label: t("Projets créés"),
      value: String(allProjects.length),
      hint: t("Dans votre workspace"),
      icon: FolderKanban,
      accent: false,
    },
    {
      label: t("Générations IA"),
      value: String(runs.length),
      hint: t("Exécutions enregistrées"),
      icon: Activity,
      accent: false,
    },
    {
      label: t("Plan actuel"),
      value: t(planLabel(profile?.plan)),
      hint: profile?.role === "admin" ? t("Administrateur") : t("Compte utilisateur"),
      icon: Layers,
      accent: false,
    },
    {
      label: t("Crédits IA"),
      value: String(credits),
      hint: t("Disponibles sur votre compte"),
      icon: Zap,
      accent: true,
    },
  ];

  if (!allowed) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-outline-variant/20 bg-surface-container p-8 text-center">
        <ShieldCheck size={28} className="mx-auto text-primary-text" />
        <h1 className="mt-3 font-headline-md text-headline-md font-bold text-on-surface">
          {t("Accès en lecture non autorisé")}
        </h1>
        <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">
          {t("Votre administrateur a désactivé la consultation de ce workspace.")}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wide text-primary-text">
            {t("Workspace / Accueil")}
          </p>
          <h1 className="mt-1 font-headline-lg text-[28px] font-bold tracking-tight text-on-surface sm:text-headline-lg">
            {t("Bon retour, {name}", { name: firstName })}
          </h1>
          <p className="mt-2 max-w-2xl font-body-md text-body-md text-on-surface-variant">
            {t("Retrouvez vos projets, vos exécutions et vos crédits enregistrés dans votre compte")}{" "}
            <span className="font-semibold text-on-surface">{t(planLabel(profile?.plan))}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/boilerplates"
            className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/40 bg-surface-container px-4 py-2.5 font-label-md text-label-md font-medium text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
          >
            {t("Explorer le catalogue")}
            <ArrowUpRight size={16} />
          </Link>
          <Link
            href="/dashboard/generateur"
            className="inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] shadow-lg transition-transform hover:bg-[#e9c400] active:scale-95 cursor-pointer"
          >
            <Plus size={16} />
            {t("Nouveau projet IA")}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${
                s.accent
                  ? "border-[#FFD700]/30 bg-gradient-to-br from-[#FFD700]/10 to-surface-container"
                  : "border-outline-variant/20 bg-surface-container"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-label-sm text-[11px] uppercase tracking-wide text-on-surface-variant">
                  {s.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    s.accent
                      ? "bg-[#FFD700]/15 text-primary-text"
                      : "bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  <Icon size={16} />
                </span>
              </div>
              <div className="mt-2 font-headline-lg text-3xl font-bold text-on-surface">{s.value}</div>
              <div className="mt-1 font-body-sm text-[11px] text-on-surface-variant">{s.hint}</div>
            </div>
          );
        })}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#FFD700]/25 bg-gradient-to-br from-surface-container-high to-surface-container p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#FFD700_1px,transparent_1px)] opacity-[0.06] [background-size:22px_22px]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD700]/25 bg-[#FFD700]/10 px-2.5 py-1 font-label-sm text-[10px] font-semibold uppercase tracking-wide text-primary-text">
              <Sparkles size={12} />
              {t("Générateur d'applications")}
            </span>
            <h2 className="mt-3 font-headline-md text-headline-md font-bold text-on-surface">
              {t("Décrivez votre application, NETERO la construit")}
            </h2>
            <p className="mt-1 max-w-2xl font-body-sm text-body-sm text-on-surface-variant">
              {t("Choisissez une architecture, associez un projet existant et lancez une génération. Chaque exécution est enregistrée dans votre historique.")}
            </p>
          </div>
          <Link
            href="/dashboard/generateur"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 cursor-pointer"
          >
            {t("Lancer la génération")}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant/20 px-5 py-4">
            <div>
              <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                {t("Derniers projets & activités")}
              </h2>
              <p className="font-body-sm text-[12px] text-on-surface-variant">
                {allProjects.length} {t(allProjects.length > 1 ? "projets" : "projet")} {t("dans votre workspace")}
              </p>
            </div>
            <Link
              href="/dashboard/projets"
              className="inline-flex items-center gap-1 font-label-sm text-[12px] font-semibold text-primary-text hover:underline"
            >
              {t("Voir tous les projets")}
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-outline-variant/15">
            {projects.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <FolderKanban size={26} className="mx-auto text-primary-text" />
                <p className="mt-3 font-label-md text-label-md font-semibold text-on-surface">
                  {t("Aucun projet enregistré")}
                </p>
                <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
                  {t("Créez votre premier projet depuis la gestion des projets.")}
                </p>
                <Link
                  href="/dashboard/projets"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
                >
                  {t("Gérer les projets")}
                  <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              projects.map((p) => {
                const Icon = p.tone === "success" ? Sparkles : p.tone === "warning" ? Boxes : ShieldCheck;
                return (
                  <div
                    key={p.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-container-high sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-container-highest text-primary-text">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/projets/${p.id}`}
                            className="truncate font-label-md text-label-md font-semibold text-on-surface hover:text-primary-text"
                          >
                            {p.name}
                          </Link>
                          <span className="rounded bg-surface-container-highest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant">
                            {p.version}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-body-sm text-[11px] text-on-surface-variant">
                          {p.stack.join(" • ") || p.category}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-label-sm text-[10px] font-semibold ${toneClasses[p.tone] ?? toneClasses.neutral}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {t(p.status)}
                      </span>
                      <span className="hidden items-center gap-1 font-body-sm text-[11px] text-on-surface-variant md:inline-flex">
                        <Clock size={12} />
                        {formatDate(p.updatedAt)}
                      </span>
                      <Link
                        href={`/dashboard/projets/${p.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant/40 px-2.5 py-1.5 font-label-sm text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface cursor-pointer"
                      >
                        <GitBranch size={12} />
                        {t("Détails")}
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container">
          <div className="flex items-center gap-2 border-b border-outline-variant/20 px-5 py-4">
            <Activity size={16} className="text-primary-text" />
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {t("Utilisation du compte")}
            </h2>
          </div>
          <div className="p-5">
            <div className="flex items-end justify-between">
              <div className="font-headline-lg text-3xl font-bold text-on-surface">{credits}</div>
              <span className="font-body-sm text-[11px] text-on-surface-variant">{t("crédits disponibles")}</span>
            </div>
            <ul className="mt-5 space-y-3 font-body-sm text-[12px]">
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t("Formule")}</span>
                <span className="font-semibold text-on-surface">{t(planLabel(profile?.plan))}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t("Générations")}</span>
                <span className="font-semibold text-on-surface">{runs.length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t("Projets")}</span>
                <span className="font-semibold text-on-surface">{allProjects.length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t("Statut du compte")}</span>
                <span className="font-semibold text-on-surface capitalize">{t(profile?.status ?? "actif")}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t("Dernière mise à jour")}</span>
                <span className="font-semibold text-on-surface">{formatDate(profile?.updated_at)}</span>
              </li>
            </ul>

            <Link
              href="/dashboard/parametres"
              className="mt-5 flex items-center justify-between rounded-xl border border-outline-variant/25 bg-surface-container-lowest px-3 py-2.5 transition-colors hover:bg-surface-container-high"
            >
              <div>
                <div className="font-label-sm text-[11px] font-semibold text-on-surface">
                  {t("Préférences du compte")}
                </div>
                <div className="font-body-sm text-[10px] text-on-surface-variant">
                  {t("Gérez votre profil et vos permissions")}
                </div>
              </div>
              <ArrowUpRight size={14} className="text-primary-text" />
            </Link>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="font-label-sm text-[11px] uppercase tracking-wide text-primary-text">
              {t("Activité récente")}
            </p>
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {t("Vos dernières exécutions d'IA")}
            </h2>
          </div>
          <Link
            href="/dashboard/historique"
            className="inline-flex items-center gap-1 font-label-sm text-[12px] font-semibold text-primary-text hover:underline"
          >
            {t("Voir l'historique")}
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {recentRuns.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant/30 bg-surface-container/50 p-8 text-center md:col-span-3">
              <Cpu size={26} className="mx-auto text-primary-text" />
              <p className="mt-3 font-label-md text-label-md font-semibold text-on-surface">
                {t("Aucune génération enregistrée")}
              </p>
              <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
                {t("Lancez une génération pour voir apparaître vos exécutions ici.")}
              </p>
              <Link
                href="/dashboard/generateur"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
              >
                {t("Ouvrir le générateur")}
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            recentRuns.map((run, index) => (
              <div
                key={run.id}
                className="relative overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface-container p-5 transition-colors hover:border-[#FFD700]/30 hover:bg-surface-container-high"
              >
                <div className="flex items-center justify-between">
                  <span className="font-headline-lg text-2xl font-bold text-on-surface-variant/25">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-highest text-primary-text">
                    <Cpu size={18} />
                  </span>
                </div>
                <h3 className="mt-3 line-clamp-2 font-label-md text-label-md font-bold text-on-surface">
                  {run.prompt || t("Exécution sans description")}
                </h3>
                <p className="mt-1.5 font-body-sm text-[12px] leading-relaxed text-on-surface-variant">
                  {t(run.status)} • {run.model}
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-surface-container-lowest px-2 py-1 font-code text-[10px] text-primary-text">
                  <CheckCircle2 size={11} />
                  {run.credits} {t("crédits")} • {run.files} {t("fichiers")} • {run.duration} s
                </div>
                <div className="mt-2 font-body-sm text-[10px] text-on-surface-variant">
                  {formatDateTime(run.createdAt)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="font-label-sm text-[11px] uppercase tracking-wide text-primary-text">
              {t("Reprendre le travail")}
            </p>
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {t("Vos projets enregistrés")}
            </h2>
          </div>
          <Link
            href="/dashboard/projets"
            className="inline-flex items-center gap-1 font-label-sm text-[12px] font-semibold text-primary-text hover:underline"
          >
            {t("Tous les projets")}
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {allProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant/30 bg-surface-container/50 p-8 text-center md:col-span-3">
              <Star size={26} className="mx-auto text-primary-text" />
              <p className="mt-3 font-label-md text-label-md font-semibold text-on-surface">
                {t("Aucun projet à reprendre")}
              </p>
              <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
                {t("Ajoutez un projet pour le retrouver dans le générateur et sur cette page.")}
              </p>
              <Link
                href="/dashboard/projets"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
              >
                {t("Créer un projet")}
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            allProjects.slice(0, 3).map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/projets/${p.id}`}
                className="flex flex-col rounded-2xl border border-outline-variant/20 bg-surface-container p-5 transition-colors hover:border-[#FFD700]/30 hover:bg-surface-container-high"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container-highest text-primary-text">
                    <FolderKanban size={18} />
                  </span>
                  <span className="inline-flex items-center gap-1 font-label-sm text-[11px] font-semibold text-primary-text">
                    <Star size={12} className="fill-[#FFD700]" />
                    {p.version}
                  </span>
                </div>
                <h3 className="mt-3 font-label-md text-label-md font-bold text-on-surface">{p.name}</h3>
                <p className="mt-1 flex-1 font-body-sm text-[12px] leading-relaxed text-on-surface-variant">
                  {p.description || p.category}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.stack.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-outline-variant/30 bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <span className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer">
                  {t("Consulter les détails")}
                  <ArrowRight size={14} />
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
