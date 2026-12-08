import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Crown,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyHint, PageHeader, Panel, PanelHeader, StatTile, StatusPill, type Tone } from "@/components/dashboard/ui";
import { getCurrentProfile, requireUser, type UserPlan } from "@/lib/auth";
import { getUserInvoices } from "@/lib/data/platform";
import { cliId, formatDate, planLabel } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Mon abonnement & Facturation â€” NETERO",
};

export const instant = false;

const planConfig: Record<
  UserPlan,
  { name: string; description: string; limit: string; features: string[] }
> = {
  free: {
    name: "Gratuit",
    description: "AccÃ¨s au gÃ©nÃ©rateur et suivi de vos projets depuis votre workspace.",
    limit: "GÃ©nÃ©rations soumises au solde de crÃ©dits disponible",
    features: [
      "GÃ©nÃ©rations IA selon votre solde de crÃ©dits",
      "Historique complet de vos exÃ©cutions",
      "Gestion de vos projets personnels",
    ],
  },
  pro: {
    name: "Pro All-Access",
    description: "AccÃ¨s Ã©tendu au catalogue et au moteur de gÃ©nÃ©ration IA.",
    limit: "GÃ©nÃ©rations soumises au solde de crÃ©dits disponible",
    features: [
      "AccÃ¨s Ã  l'ensemble du catalogue de boilerplates",
      "GÃ©nÃ©rations IA avec votre solde de crÃ©dits",
      "Licence commerciale pour vos projets clients",
      "Synchronisation CLI multi-appareils",
    ],
  },
  lifetime: {
    name: "Lifetime",
    description: "Licence Ã  vie, sans renouvellement d'abonnement.",
    limit: "GÃ©nÃ©rations sans quota mensuel",
    features: [
      "AccÃ¨s permanent Ã  toutes les fonctionnalitÃ©s",
      "GÃ©nÃ©rations IA sans quota mensuel",
      "Licence commerciale pour vos projets clients",
      "Synchronisation CLI multi-appareils",
    ],
  },
};

function fcfa(value: number) {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value)} â‚¬`;
}

function invoiceTone(status: string): Tone {
  if (/(rÃ©ussi|reussi|payÃ©|paye|paid|succÃ¨s|succes)/i.test(status)) return "success";
  if (/(Ã©chec|echec|fail|error|litige)/i.test(status)) return "danger";
  return "warning";
}

export default async function AbonnementPage() {
  await connection();
  const user = await requireUser();
  const t = createTranslator(await getLang());
  const [profile, invoices] = await Promise.all([
    getCurrentProfile(),
    getUserInvoices(user.id),
  ]);

  const plan = profile?.plan ?? "free";
  const details = planConfig[plan];
  const credits = profile?.credits ?? 0;
  const lastInvoice = invoices[0];

  const stats = [
    {
      label: t("Licence"),
      value: t(planLabel(plan)),
      hint: t(details.description),
      icon: <Crown size={16} />,
      accent: true,
    },
    {
      label: t("CrÃ©dits IA"),
      value: String(credits),
      hint: t(details.limit),
      icon: <Zap size={16} />,
      accent: false,
    },
    {
      label: t("Factures"),
      value: String(invoices.length),
      hint: t("paiements enregistrÃ©s"),
      icon: <Receipt size={16} />,
      accent: false,
    },
    {
      label: t("Identifiant CLI"),
      value: cliId(profile?.id ?? user.id),
      hint: t("associÃ© Ã  votre compte"),
      icon: <BadgeCheck size={16} />,
      accent: false,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow={t("Workspace / Compte / Facturation")}
        title={t("Mon abonnement & Facturation")}
        description={t("Consultez votre formule, vos crÃ©dits, vos transactions enregistrÃ©es et les dÃ©tails de votre compte.")}
        actions={
          <Link
            href="/dashboard/parametres"
            className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/40 bg-surface-container px-4 py-2.5 font-label-md text-label-md font-medium text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
          >
            <RefreshCw size={15} />
            {t("GÃ©rer mon compte")}
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map((stat) => (
          <StatTile
            key={stat.label}
            label={stat.label}
            value={stat.value}
            hint={stat.hint}
            icon={stat.icon}
            accent={stat.accent}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel className="relative overflow-hidden border-[#FFD700]/30 bg-gradient-to-br from-[#FFD700]/12 via-surface-container to-surface-container">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#FFD700_1px,transparent_1px)] opacity-[0.07] [background-size:24px_24px]" />
            <div className="relative p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD700]/30 bg-[#FFD700]/10 px-2.5 py-1 font-label-sm text-[10px] font-semibold uppercase tracking-wide text-primary-text">
                    <Crown size={12} />
                    {t("Plan actuel")}
                  </span>
                  <h2 className="mt-3 font-headline-lg text-2xl font-bold text-on-surface">
                    {t(details.name)}
                  </h2>
                  <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
                    {t(details.description)}
                  </p>
                </div>
                <StatusPill tone={plan === "free" ? "neutral" : "success"}>
                  {t(planLabel(plan))}
                </StatusPill>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                {details.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-start gap-2 font-body-sm text-[12px] text-on-surface-variant"
                  >
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-primary-text" />
                    {t(feature)}
                  </div>
                ))}
              </div>

              <div className="mt-5">
                <p className="mb-1.5 font-label-sm text-[11px] uppercase tracking-wide text-on-surface-variant">
                  {t("Identifiant CLI")}
                </p>
                <CopyButton text={cliId(profile?.id ?? user.id)} label={t("ID de compte :")} />
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("CrÃ©dits de gÃ©nÃ©ration")}
              description={`${credits} ${t("crÃ©dits disponibles")} â€” ${t(details.limit)}.`}
              icon={<Zap size={18} />}
              action={
                <StatusPill tone={credits > 0 ? "success" : "warning"}>
                  {credits} {t("crÃ©dits")}
                </StatusPill>
              }
            />
            <div className="p-5">
              <div className="flex items-end justify-between">
                <div className="font-headline-lg text-3xl font-bold text-on-surface">{credits}</div>
                <span className="font-body-sm text-[11px] text-on-surface-variant">
                  {t("solde rÃ©el de votre compte")}
                </span>
              </div>

              <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-outline-variant/25 bg-surface-container-lowest px-3 py-3 sm:flex-row sm:items-center">
                <div>
                  <div className="font-label-sm text-[11px] font-semibold text-on-surface">
                    {t("DÃ©tails de la formule")}
                  </div>
                  <div className="font-body-sm text-[10px] text-on-surface-variant">
                    {t(details.limit)} â€” {t("plan")} {t(planLabel(plan))}.
                  </div>
                </div>
                <Link
                  href="/dashboard/parametres"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[11px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
                >
                  {t("Voir les paramÃ¨tres")}
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={t("Historique des factures")}
              description={t("Transactions enregistrÃ©es sur votre compte.")}
              icon={<Receipt size={18} />}
            />
            {invoices.length === 0 ? (
              <EmptyHint>{t("Aucune facture enregistrÃ©e pour votre compte.")}</EmptyHint>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-outline-variant/20 font-label-sm text-[10px] uppercase tracking-wide text-on-surface-variant">
                      <th className="px-5 py-2.5 font-semibold">{t("Date")}</th>
                      <th className="px-5 py-2.5 font-semibold">{t("RÃ©fÃ©rence")}</th>
                      <th className="hidden px-5 py-2.5 font-semibold md:table-cell">{t("DÃ©signation")}</th>
                      <th className="px-5 py-2.5 font-semibold">{t("Montant")}</th>
                      <th className="hidden px-5 py-2.5 font-semibold lg:table-cell">{t("MÃ©thode")}</th>
                      <th className="px-5 py-2.5 font-semibold">{t("Statut")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="font-body-sm text-[12px]">
                        <td className="whitespace-nowrap px-5 py-3 text-on-surface-variant">
                          {formatDate(inv.date)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 font-code text-[10px] text-on-surface">
                          {inv.id}
                        </td>
                        <td className="hidden px-5 py-3 text-on-surface-variant md:table-cell">
                          {inv.product}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 font-semibold text-on-surface">
                          {fcfa(inv.amount)}
                        </td>
                        <td className="hidden whitespace-nowrap px-5 py-3 text-on-surface-variant lg:table-cell">
                          {inv.method}
                        </td>
                        <td className="px-5 py-3">
                          <StatusPill tone={invoiceTone(inv.status)}>{t(inv.status)}</StatusPill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex items-center gap-2 border-t border-outline-variant/20 px-5 py-3 font-body-sm text-[11px] text-on-surface-variant">
              <ShieldCheck size={13} className="text-emerald-400" />
              {t("Les transactions affichÃ©es proviennent de votre historique de paiement.")}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title={t("Moyen de paiement")} icon={<CreditCard size={18} />} />
            {lastInvoice ? (
              <div className="p-5">
                <div className="rounded-xl border border-outline-variant/25 bg-gradient-to-br from-surface-container-high to-surface-container-lowest p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                      {t("Dernier moyen utilisÃ©")}
                    </span>
                    <BadgeCheck size={16} className="text-primary-text" />
                  </div>
                  <p className="mt-6 font-code text-[15px] tracking-widest text-on-surface">
                    {lastInvoice.method}
                  </p>
                  <div className="mt-2 flex items-center justify-between font-body-sm text-[10px] text-on-surface-variant">
                    <span>{lastInvoice.product}</span>
                    <span>{formatDate(lastInvoice.date)}</span>
                  </div>
                </div>
                <Link
                  href="/dashboard/parametres"
                  className="mt-3 block w-full rounded-lg border border-outline-variant/40 px-3 py-2 text-center font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
                >
                  {t("GÃ©rer les informations du compte")}
                </Link>
              </div>
            ) : (
              <EmptyHint>{t("Aucun moyen de paiement enregistrÃ©.")}</EmptyHint>
            )}
          </Panel>

          <Panel>
            <PanelHeader title={t("Support")} icon={<Sparkles size={18} />} />
            <div className="p-5">
              <h3 className="font-label-md text-[13px] font-bold text-on-surface">
                {t("Besoin d'aide sur votre abonnement ?")}
              </h3>
              <p className="mt-1 font-body-sm text-[11px] leading-relaxed text-on-surface-variant">
                {t("Consultez les paramÃ¨tres de votre compte ou contactez l'Ã©quipe NETERO pour toute question relative Ã  votre formule.")}
              </p>
              <Link
                href="/contact"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#FFD700]/40 bg-[#FFD700]/10 px-3 py-2 font-label-sm text-[12px] font-semibold text-primary-text transition-colors hover:bg-[#FFD700]/15 cursor-pointer"
              >
                {t("Contacter le support")}
                <ArrowRight size={14} />
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

