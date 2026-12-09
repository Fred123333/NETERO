"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileCode2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Panel, PanelHeader, StatusPill } from "@/components/dashboard/ui";

type Mode = "developer" | "beginner";

type Entity = { name: string; fields: string[] };
type Spec = {
  name: string;
  slug: string;
  summary: string;
  audience: string;
  problem: string;
  roles: string[];
  modules: string[];
  pages: string[];
  entities: Entity[];
  stack: { framework: string; database: string; auth: string; styling: string; payments: string };
  constraints: string[];
};

type Generated = { runId: string; files: { path: string; size: number }[]; creditsRemaining: number };

const COST = 10;

function linesToList(v: string) { return v.split(/\n|,/).map((s) => s.trim()).filter(Boolean).slice(0, 20); }
function listToLines(v: string[]) { return v.join("\n"); }

export function GeneratorWizard({
  initialCredits,
  plan,
  projects,
}: {
  initialCredits: number;
  plan: string;
  projects: { id: string; name: string }[];
}) {
  const [mode, setMode] = useState<Mode>("beginner");
  const [prompt, setPrompt] = useState("");
  const [projectId, setProjectId] = useState("");
  const [spec, setSpec] = useState<Spec | null>(null);
  const [specLoading, setSpecLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [credits, setCredits] = useState(initialCredits);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const router = useRouter();

  const canGenerate = credits >= COST && prompt.trim().length >= 10 && !!spec && !genLoading;

  const modulesText = useMemo(() => (spec ? listToLines(spec.modules) : ""), [spec]);
  const pagesText = useMemo(() => (spec ? listToLines(spec.pages) : ""), [spec]);

  async function buildSpec() {
    setError(null); setSpecLoading(true); setGenerated(null);
    try {
      const res = await fetch("/api/ai/spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Impossible de générer la spécification.");
      setSpec(data.spec as Spec);
      setStep(2);
    } catch (e: any) {
      setError(e.message || "Erreur inattendue.");
    } finally { setSpecLoading(false); }
  }

  async function launchGeneration() {
    if (!spec) return;
    setError(null); setGenLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode, projectId: projectId || null, spec, projectName: spec.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Génération impossible.");
      setGenerated({ runId: data.runId, files: data.files, creditsRemaining: data.creditsRemaining });
      setCredits(data.creditsRemaining);
      setStep(3);
      router.refresh();
    } catch (e: any) {
      setError(e.message || "Erreur inattendue.");
    } finally { setGenLoading(false); }
  }

  function updateSpec<K extends keyof Spec>(key: K, value: Spec[K]) {
    if (!spec) return;
    setSpec({ ...spec, [key]: value });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          { n: 1, label: "Besoin & mode" },
          { n: 2, label: "Spécification à valider" },
          { n: 3, label: "Génération & livraison" },
        ].map((s) => (
          <div key={s.n} className={`flex items-center gap-3 rounded-xl border p-3 ${step === s.n ? "border-[#FFD700]/35 bg-[#FFD700]/5" : "border-outline-variant/20 bg-surface-container"}`}>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-headline-sm text-sm font-bold ${step > s.n ? "bg-emerald-500/15 text-emerald-400" : step === s.n ? "bg-[#FFD700]/15 text-primary-text" : "bg-surface-container-highest text-on-surface-variant"}`}>
              {step > s.n ? <Check size={16} /> : `0${s.n}`}
            </span>
            <p className={`font-label-md text-[13px] font-semibold ${step >= s.n ? "text-on-surface" : "text-on-surface-variant"}`}>{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel>
            <PanelHeader title="01 — Votre besoin" description="Choisissez un mode puis décrivez l'application à créer." icon={<Wand2 size={18} />} />
            <div className="space-y-4 p-5">
              <div>
                <p className="mb-2 font-label-sm text-[11px] font-semibold text-on-surface-variant">Mode</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {([
                    { v: "beginner" as const, t: "Non-développeur", d: "Je décris mon idée, NETERO structure le projet." },
                    { v: "developer" as const, t: "Développeur", d: "Je précise le besoin et les choix techniques." },
                  ]).map((o) => (
                    <button key={o.v} type="button" onClick={() => setMode(o.v)}
                      className={`rounded-xl border p-3 text-left transition-colors ${mode === o.v ? "border-[#FFD700]/40 bg-[#FFD700]/5" : "border-outline-variant/25 bg-surface-container-lowest hover:bg-surface-container"}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-label-md text-[13px] font-bold text-on-surface">{o.t}</span>
                        {mode === o.v && <span className="h-2 w-2 rounded-full bg-[#FFD700]" />}
                      </div>
                      <p className="mt-1 font-body-sm text-[11px] text-on-surface-variant">{o.d}</p>
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Décrivez votre application</span>
                <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5}
                  placeholder={mode === "beginner" ? "Ex: Je veux une application pour gérer les réservations de mon salon de coiffure, avec un espace client et un tableau de bord admin..." : "Ex: SaaS B2B de gestion de factures: auth Supabase, organisations, CRUD factures/clients, dashboard KPIs, export PDF, Stripe..."}
                  className="w-full resize-none rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2.5 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-[#FFD700]/50 focus:outline-none" />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Projet associé (optionnel)</span>
                <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2.5 font-body-sm text-[12px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none">
                  <option value="">Aucun projet</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>

              <button type="button" onClick={buildSpec} disabled={specLoading || prompt.trim().length < 10}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-5 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 disabled:opacity-50 cursor-pointer">
                {specLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {specLoading ? "Analyse en cours..." : "Analyser et proposer la spécification"}
              </button>
            </div>
          </Panel>

          {spec && (
            <Panel>
              <PanelHeader title="02 — Spécification (à valider)" description="Vérifiez et ajustez avant la génération. Cette version sera utilisée pour produire le code." icon={<FileCode2 size={18} />} />
              <div className="space-y-4 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Nom du projet</span>
                    <input value={spec.name} onChange={(e) => updateSpec("name", e.target.value)} className="w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-body-sm text-[12px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Public cible</span>
                    <input value={spec.audience} onChange={(e) => updateSpec("audience", e.target.value)} className="w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-body-sm text-[12px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none" />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Résumé</span>
                  <textarea value={spec.summary} onChange={(e) => updateSpec("summary", e.target.value)} rows={2} className="w-full resize-none rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-body-sm text-[12px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none" />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Modules (1 par ligne)</span>
                    <textarea value={modulesText} onChange={(e) => updateSpec("modules", linesToList(e.target.value))} rows={5} className="w-full resize-none rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-code text-[11px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-label-sm text-[11px] font-semibold text-on-surface-variant">Pages (1 par ligne)</span>
                    <textarea value={pagesText} onChange={(e) => updateSpec("pages", linesToList(e.target.value))} rows={5} className="w-full resize-none rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-code text-[11px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none" />
                  </label>
                </div>
                <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-4">
                  <p className="font-label-sm text-[11px] font-semibold text-on-surface-variant">Stack proposée</p>
                  <div className="mt-2 grid gap-2 font-body-sm text-[12px] text-on-surface sm:grid-cols-2">
                    <div><span className="text-on-surface-variant">Framework :</span> {spec.stack.framework}</div>
                    <div><span className="text-on-surface-variant">Base :</span> {spec.stack.database}</div>
                    <div><span className="text-on-surface-variant">Auth :</span> {spec.stack.auth}</div>
                    <div><span className="text-on-surface-variant">UI :</span> {spec.stack.styling}</div>
                  </div>
                </div>
                <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-4">
                  <p className="font-label-sm text-[11px] font-semibold text-on-surface-variant">Entités de données</p>
                  <div className="mt-2 space-y-1">
                    {spec.entities.map((e) => (
                      <div key={e.name} className="font-code text-[11px] text-on-surface">
                        <span className="text-primary-text">{e.name}</span>
                        <span className="text-on-surface-variant"> — {e.fields.join(", ")}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button type="button" onClick={launchGeneration} disabled={!canGenerate}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-5 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 disabled:opacity-50 cursor-pointer">
                  {genLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {genLoading ? "Génération en cours..." : `Lancer la génération (${COST} crédits)`}
                </button>
                <p className="font-body-sm text-[11px] text-on-surface-variant">
                  La génération est exécutée côté serveur. Les crédits sont débités uniquement après création du projet. Le code généré doit être relu et testé avant mise en production.
                </p>
              </div>
            </Panel>
          )}

          {generated && (
            <Panel className="border-emerald-500/25">
              <PanelHeader title="03 — Projet généré" description="Votre code source est prêt. Téléchargez le ZIP puis installez les dépendances." icon={<Check size={18} />} />
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="success">Terminé</StatusPill>
                  <span className="font-body-sm text-[12px] text-on-surface-variant">{generated.files.length} fichiers générés</span>
                  <span className="font-body-sm text-[12px] text-on-surface-variant">• {generated.creditsRemaining} crédits restants</span>
                </div>
                <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-4">
                  <p className="mb-2 font-label-sm text-[11px] font-semibold text-on-surface-variant">Fichiers</p>
                  <div className="grid gap-1 font-code text-[11px] text-on-surface-variant sm:grid-cols-2">
                    {generated.files.map((f) => <div key={f.path}>{f.path}</div>)}
                  </div>
                </div>
                <div className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-4">
                  <p className="mb-2 font-label-sm text-[11px] font-semibold text-on-surface-variant">Vérifications</p>
                  <ul className="space-y-1 font-body-sm text-[12px] text-on-surface-variant">
                    <li className="flex items-center gap-2"><Check size={13} className="text-emerald-400" /> Structure projet générée (App Router, TS, config)</li>
                    <li className="flex items-center gap-2"><Check size={13} className="text-emerald-400" /> Spécification enregistrée avec la génération</li>
                    <li className="flex items-center gap-2"><Check size={13} className="text-emerald-400" /> Aucun secret inclus dans l’archive</li>
                    <li className="flex items-center gap-2"><ShieldCheck size={13} className="text-primary-text" /> À faire localement : <code className="font-code">npm install</code>, <code className="font-code">npm run build</code>, tests métier</li>
                  </ul>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a href={`/api/ai/runs/${generated.runId}/download`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-5 py-2.5 font-label-md text-label-md font-semibold text-[#171717] hover:bg-[#e9c400]">
                    <Download size={16} /> Télécharger le ZIP
                  </a>
                  <Link href="/dashboard/historique" className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/40 px-5 py-2.5 font-label-md text-label-md font-medium text-on-surface hover:bg-surface-container-high">
                    Voir l’historique <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </Panel>
          )}

          {error && (
            <Panel className="border-red-500/30 bg-red-500/5">
              <div className="p-5">
                <p className="font-label-md text-[13px] font-bold text-red-400">Erreur</p>
                <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">{error}</p>
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-4">
          <Panel className="border-[#FFD700]/25">
            <PanelHeader title="Votre quota" description="Contrôle serveur (non modifiable côté client)." icon={<ShieldCheck size={18} />} />
            <div className="space-y-2 p-5">
              {[
                { k: "Plan", v: plan },
                { k: "Crédits disponibles", v: String(credits) },
                { k: "Coût / génération", v: `${COST} crédits` },
                { k: "Générations possibles", v: String(Math.floor(credits / COST)) },
              ].map((r) => (
                <div key={r.k} className="flex items-center justify-between gap-2 rounded-lg border border-outline-variant/20 bg-surface-container-lowest px-2.5 py-1.5">
                  <span className="font-body-sm text-[11px] text-on-surface-variant">{r.k}</span>
                  <span className="font-code text-[11px] text-on-surface">{r.v}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Avant de lancer" description="Conditions importantes." icon={<FileCode2 size={18} />} />
            <div className="p-5 font-body-sm text-[12px] leading-relaxed text-on-surface-variant space-y-2">
              <p>Le générateur produit une base de projet (MVP) à partir de votre spécification validée.</p>
              <p>Vous restez responsable de la vérification, des tests, de la sécurité et du déploiement.</p>
              <p>Aucun secret n’est inclus. Les crédits sont vérifiés et débités côté serveur.</p>
            </div>
          </Panel>

          <div className="rounded-2xl border border-outline-variant/20 bg-surface-container px-5 py-4">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 font-label-sm text-[12px] font-medium text-on-surface-variant transition-colors hover:text-on-surface">
              <ArrowLeft size={14} /> Retour au tableau de bord
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
