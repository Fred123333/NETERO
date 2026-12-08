import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowRight, Compass, Heart, Layers, Sparkles } from "lucide-react";
import { EmptyHint, PageHeader, Panel, PanelHeader, StatTile, StatusPill } from "@/components/dashboard/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toggleFavorite } from "@/app/admin/actions";
import { requireUser } from "@/lib/auth";
import { getBoilerplates, getUserFavorites } from "@/lib/data/platform";
import { formatDate } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Mes favoris â€” NETERO",
};

export const instant = false;

type BoilerplateRow = Record<string, unknown>;

function text(value: unknown, fallback = "â€”") {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number") return String(value);
  return fallback;
}

function stackOf(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function priceOf(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount)) return "â€”";
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount)} â‚¬`;
}

async function removeFavoriteAction(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  if (id) await toggleFavorite(id);
}

export default async function FavorisPage() {
  await connection();
  const user = await requireUser();
  const t = createTranslator(await getLang());
  const [favoriteIds, boilerplates] = await Promise.all([
    getUserFavorites(user.id),
    getBoilerplates(),
  ]);

  const favorites = favoriteIds
    .map((id) => boilerplates.find((row) => String(row.id) === id))
    .filter((row): row is BoilerplateRow => Boolean(row));

  const categories = Array.from(new Set(favorites.map((row) => text(row.category, "Autre"))));
  const filters = ["Tous", ...categories];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow={t("BibliothÃ¨que favoris")}
        title={t("Mes favoris")}
        description={t("Retrouvez les boilerplates Ã©pinglÃ©s depuis le catalogue et retirez ceux que vous n'utilisez plus.")}
        actions={
          <Link
            href="/dashboard/boilerplates"
            className="inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 cursor-pointer"
          >
            <Compass size={16} />
            {t("Explorer le catalogue")}
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatTile
          label={t("Favoris Ã©pinglÃ©s")}
          value={String(favorites.length)}
          hint={t("sur votre compte")}
          icon={<Heart size={16} />}
          accent
        />
        <StatTile
          label={t("Templates disponibles")}
          value={String(boilerplates.length)}
          hint={t("dans le catalogue")}
          icon={<Layers size={16} />}
        />
        <StatTile
          label={t("CatÃ©gories couvertes")}
          value={String(categories.length)}
          hint={t("parmi vos favoris")}
          icon={<Sparkles size={16} />}
        />
      </div>

      {favorites.length === 0 ? (
        <Panel className="p-10 text-center">
          <Heart size={30} className="mx-auto text-primary-text" />
          <h2 className="mt-4 font-headline-sm text-headline-sm font-bold text-on-surface">
            {t("Aucun favori pour le moment")}
          </h2>
          <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">
            {t("Parcourez le catalogue des boilerplates et Ã©pinglez les modÃ¨les qui vous intÃ©ressent.")}
          </p>
          <Link
            href="/dashboard/boilerplates"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 cursor-pointer"
          >
            <Layers size={16} />
            {t("Voir le catalogue des boilerplates")}
          </Link>
        </Panel>
      ) : (
        <Tabs defaultValue="Tous">
          <Panel className="p-4 sm:p-5">
            <TabsList variant="line" className="h-auto gap-1 bg-transparent p-0">
              {filters.map((category) => (
                <TabsTrigger
                  key={category}
                  value={category}
                  className="h-8 rounded-full border border-outline-variant/30 bg-surface-container-lowest px-3 font-label-sm text-[11px] font-medium text-on-surface-variant data-[active]:border-[#FFD700]/40 data-[active]:bg-[#FFD700]/10 data-[active]:text-primary-text"
                >
                  {t(category)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Panel>

          {filters.map((category) => {
            const rows = category === "Tous" ? favorites : favorites.filter((row) => text(row.category, "Autre") === category);
            return (
              <TabsContent key={category} value={category} className="outline-none">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {rows.map((b) => {
                    const stack = stackOf(b.stack);
                    const categoryLabel = text(b.category, "Autre");
                    return (
                      <div
                        key={String(b.id)}
                        className="group flex flex-col rounded-2xl border border-outline-variant/20 bg-surface-container p-5 transition-colors hover:border-[#FFD700]/30 hover:bg-surface-container-high"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-label-sm text-[10px] font-semibold uppercase tracking-wide text-primary-text">
                              {categoryLabel}
                            </p>
                            <h2 className="mt-1 font-headline-sm text-lg font-bold text-on-surface">
                              {text(b.title, "Boilerplate")}
                            </h2>
                          </div>
                          <span className="rounded-lg border border-[#FFD700]/30 bg-[#FFD700]/10 p-2 text-primary-text">
                            <Heart size={15} className="fill-[#FFD700]" />
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {stack.map((item) => (
                            <span
                              key={item}
                              className="rounded border border-outline-variant/30 bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant"
                            >
                              {item}
                            </span>
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-outline-variant/15 pt-3 font-body-sm text-[11px] text-on-surface-variant">
                          <span className="font-code text-[10px]">{text(b.version, "â€”")}</span>
                          <span>{text(b.tag)}</span>
                          <StatusPill tone="neutral">{priceOf(b.price)}</StatusPill>
                        </div>
                        <div className="mt-2 font-body-sm text-[10px] text-on-surface-variant">
                          {t(text(b.status, "Statut inconnu"))} â€¢ {text(b.clones, "0")} {t("clones")} â€¢ {t("maj le")}{" "}
                          {formatDate(text(b.updated_at, ""))}
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <Link
                            href={`/dashboard/boilerplates/${String(b.id)}`}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-2 font-label-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
                          >
                            {t("Consulter les dÃ©tails")}
                            <ArrowRight size={14} />
                          </Link>
                          <form action={removeFavoriteAction}>
                            <input type="hidden" name="id" value={String(b.id)} />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 font-label-sm text-[12px] font-semibold text-red-400 transition-colors hover:bg-red-500/10 cursor-pointer"
                            >
                              <Heart size={13} />
                              {t("Retirer")}
                            </button>
                          </form>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      <Panel>
        <PanelHeader
          title={t("Synchronisation")}
          description={t("Vos favoris sont enregistrÃ©s dans votre compte et partagÃ©s entre vos appareils.")}
          icon={<Sparkles size={18} />}
          action={<StatusPill tone="success">{t("{count} favori(s)", { count: favorites.length })}</StatusPill>}
        />
        <EmptyHint>{t("Les modifications apportÃ©es Ã  vos favoris sont enregistrÃ©es immÃ©diatement.")}</EmptyHint>
      </Panel>
    </div>
  );
}

