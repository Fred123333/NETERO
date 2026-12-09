import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  Zap,
  ShieldCheck,
  Waves,
  CreditCard,
  Lock,
  Database,
  Palette,
  Activity,
  FolderArchive,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ImageGallery } from "@/components/marketing/ImageGallery";
import { CodeTree } from "@/components/marketing/CodeTree";
import { BoilerplateSidebar } from "@/components/marketing/BoilerplateSidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { boilerplateDetails } from "@/lib/data/boilerplate-details";

const iconMap = {
  stream: Waves,
  payments: CreditCard,
  lock: Lock,
  database: Database,
  palette: Palette,
  monitoring: Activity,
} as const;

/**
 * generateStaticParams — prérendu statique de chaque boilerplate connu.
 * Ajoute de nouvelles entrées dans boilerplate-details.ts → elles seront
 * prérendues automatiquement au prochain build, sans rien changer ici.
 */
export function generateStaticParams() {
  return Object.keys(boilerplateDetails).map((id) => ({ id }));
}

export default function BoilerplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<BoilerplateDetailSkeleton />}>
      <BoilerplateDetail params={params} />
    </Suspense>
  );
}

function BoilerplateDetailSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto px-gutter py-space-lg">
      <div className="h-4 w-40 rounded bg-surface-container-high animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start mt-space-lg">
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          <div className="h-8 w-2/3 rounded bg-surface-container-high animate-pulse" />
          <div className="h-4 w-full rounded bg-surface-container-high animate-pulse" />
          <div className="h-72 w-full rounded-xl bg-surface-container-high animate-pulse" />
        </div>
        <div className="lg:col-span-4 h-64 w-full rounded-xl bg-surface-container-high animate-pulse" />
      </div>
    </div>
  );
}

async function BoilerplateDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = boilerplateDetails[id];
  if (!detail) notFound();

  return (
    <div className="w-full max-w-7xl mx-auto px-gutter pt-space-xl pb-space-lg">
      <Breadcrumb
        items={[
          { label: "Boilerplates", href: "/boilerplates" },
          { label: detail.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {/* En-tête */}
          <div className="flex flex-col gap-space-md">
            <div className="flex flex-wrap items-center gap-space-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
                <Zap size={13} className="text-primary-text" />
                {detail.frameworkTag ?? "Next.js 15 App Router"}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {detail.version} ({detail.lastUpdate})
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-high text-on-surface font-label-sm text-label-sm border border-outline-variant">
                <ShieldCheck size={13} className="text-on-surface-variant" />
                {detail.license}
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold tracking-tight">
              {detail.name}
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
              {detail.subtitle}
            </p>
          </div>

          {/* Galerie (client component) */}
          <ImageGallery items={detail.gallery} />

          {/* Tabs (client component) */}
          <Tabs defaultValue="apercu" className="w-full" orientation="vertical">
            <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-space-lg">
              <TabsList className="flex flex-col items-stretch gap-1 bg-transparent p-0 h-auto w-full">
                <TabsTrigger
                  value="apercu"
                  className="justify-start px-space-md py-2.5 rounded-lg font-label-md text-label-md text-left data-[state=active]:bg-surface-container-highest data-[state=active]:text-on-surface data-[state=active]:font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  Aperçu & Fonctionnalités
                </TabsTrigger>
                <TabsTrigger
                  value="architecture"
                  className="justify-start px-space-md py-2.5 rounded-lg font-label-md text-label-md text-left data-[state=active]:bg-surface-container-highest data-[state=active]:text-on-surface data-[state=active]:font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  Architecture & Structure
                </TabsTrigger>
                <TabsTrigger
                  value="documentation"
                  className="justify-start px-space-md py-2.5 rounded-lg font-label-md text-label-md text-left data-[state=active]:bg-surface-container-highest data-[state=active]:text-on-surface data-[state=active]:font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  Documentation
                </TabsTrigger>
                <TabsTrigger
                  value="changelog"
                  className="justify-start px-space-md py-2.5 rounded-lg font-label-md text-label-md text-left data-[state=active]:bg-surface-container-highest data-[state=active]:text-on-surface data-[state=active]:font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  Changelog ({detail.version})
                </TabsTrigger>
              </TabsList>

              <div className="min-w-0">
                <TabsContent value="apercu" className="mt-0 flex flex-col gap-space-lg">
                  <div className="flex flex-col gap-space-md">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                        Fonctionnalités Incluses
                      </h2>
                      <span className="font-code text-code-snippet text-on-surface-variant font-medium">
                        {detail.features.length} modules prêts au déploiement
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                      {detail.features.map((f) => {
                        const Icon = iconMap[f.icon];
                        return (
                          <div
                            key={f.title}
                            className="p-space-md rounded-xl flex flex-col gap-space-xs bg-surface-container border border-outline-variant/20"
                          >
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-primary-text bg-surface-container-highest">
                              <Icon size={20} />
                            </div>
                            <h3 className="font-label-md text-label-md font-semibold text-on-surface">
                              {f.title}
                            </h3>
                            <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                              {f.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-space-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                        Structure de Code du Projet
                      </h2>
                      <span className="font-code text-code-snippet text-primary-text flex items-center gap-1">
                        <FolderArchive size={14} />
                        Clean Architecture standard
                      </span>
                    </div>
                    <CodeTree tree={detail.codeTree} />
                  </div>

                  <div className="flex flex-col gap-space-sm bg-surface-container-low p-space-md rounded-xl border border-outline-variant/20">
                    <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                      Prérequis & Stack Technique
                    </h2>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Pensé pour être déployé en 1 clic sur Vercel, Railway ou un VPS
                      auto-hébergé avec Docker Compose inclus.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-sm pt-space-xs">
                      {detail.stack.map((s) => (
                        <div
                          key={s.label}
                          className="p-space-sm rounded-lg flex flex-col bg-surface-container-highest border border-outline-variant/20"
                        >
                          <span className="font-label-sm text-label-sm text-on-surface-variant">
                            {s.label}
                          </span>
                          <span className="font-label-md text-label-md text-on-surface font-semibold">
                            {s.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="architecture" className="mt-0">
                  <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-space-sm border border-outline-variant/20">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                      {detail.architecture?.title ?? "Architecture & flux applicatif"}
                    </h3>
                    <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                      {detail.architecture?.body ??
                        "Le template suit une architecture modulaire prête pour la production, avec des routes serveur, une couche de données typée et des composants réutilisables."}
                    </p>
                    <div className="p-space-sm bg-surface-container-lowest rounded-lg font-code text-code-snippet text-on-surface-variant whitespace-pre-wrap">
                      {detail.architecture?.diagram ??
                        `Client UI ──► Route Handler Next.js ──► Couche de données
                  └──► Services externes (paiement, auth, stockage)`}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="documentation" className="mt-0">
                  <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-space-sm border border-outline-variant/20">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                      {detail.documentation?.title ?? "Guide de démarrage rapide"}
                    </h3>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {detail.documentation?.body ??
                        "La documentation couvre l'installation, la configuration des services externes et le déploiement sur Vercel ou un VPS."}
                    </p>
                    <div className="flex items-center gap-space-sm pt-space-xs">
                      <FolderArchive size={20} className="text-primary-text shrink-0" />
                      <span className="font-label-md text-label-md text-on-surface font-medium">
                        {detail.documentation?.note ??
                          "Manuel accessible immédiatement après acquisition"}
                      </span>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="changelog" className="mt-0">
                  <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-space-sm border border-outline-variant/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-headline-sm text-label-md font-bold text-on-surface">
                        Version {detail.changelog?.version ?? detail.version}
                      </span>
                      <span className="text-body-sm font-code text-on-surface-variant">
                        {detail.changelog?.date ?? detail.lastUpdate}
                      </span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 font-body-sm text-body-sm text-on-surface-variant">
                      {(detail.changelog?.items ?? [
                        "Mise à jour vers les dernières versions de Next.js et React.",
                        "Optimisations de performance et correctifs de sécurité.",
                        "Documentation et exemples mis à jour.",
                      ]).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </TabsContent>
              </div>
            </div>
          </Tabs>
        </div>

        <BoilerplateSidebar
          boilerplateId={detail.id}
          priceSolo={detail.priceSolo}
          priceAgency={detail.priceAgency}
          cliCommand={detail.cliCommand}
          downloadUrl={detail.downloadUrl}
          repoUrl={detail.repoUrl}
        />
      </div>
    </div>
  );
}