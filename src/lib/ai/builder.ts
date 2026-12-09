import type { SupabaseClient } from "@supabase/supabase-js";

export type BuilderMode = "developer" | "beginner";

export interface AppSpec {
  name: string;
  slug: string;
  summary: string;
  audience: string;
  problem: string;
  roles: string[];
  modules: string[];
  pages: string[];
  entities: { name: string; fields: string[] }[];
  stack: { framework: string; database: string; auth: string; styling: string; payments: string };
  constraints: string[];
  openQuestions: string[];
}

export const GENERATION_COST = 10;

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "app-saas";
}

export function defaultSpec(prompt: string, mode: BuilderMode): AppSpec {
  const name = prompt
    .split(/[\n.]/)[0]
    .replace(/(je veux|créer|creer|une application|un saas|une plateforme|build|make)/gi, "")
    .trim()
    .slice(0, 48) || "Mon SaaS";
  const slug = slugify(name);
  return {
    name,
    slug,
    summary: prompt.trim().slice(0, 500) || "Application SaaS générée par NETERO.",
    audience: mode === "beginner" ? "Utilisateurs non techniques" : "Équipe produit / développeurs",
    problem: "Automatiser un processus métier et centraliser les données.",
    roles: ["admin", "user"],
    modules: ["Authentification", "Dashboard", "Gestion des données", "Paramètres"],
    pages: ["/", "/dashboard", "/dashboard/items", "/dashboard/parametres", "/connexion"],
    entities: [
      { name: "User", fields: ["id", "email", "name", "role", "createdAt"] },
      { name: "Item", fields: ["id", "title", "status", "ownerId", "createdAt"] },
    ],
    stack: {
      framework: "Next.js (App Router) + TypeScript",
      database: "Supabase (PostgreSQL)",
      auth: "Supabase Auth",
      styling: "Tailwind CSS",
      payments: "Stripe (optionnel)",
    },
    constraints: ["Code TypeScript strict", "UI responsive", "Prêt à déployer sur Vercel"],
    openQuestions: [],
  };
}

export function normalizeSpec(input: unknown, prompt: string, mode: BuilderMode): AppSpec {
  const d = defaultSpec(prompt, mode);
  if (!input || typeof input !== "object") return d;
  const r = input as Record<string, unknown>;
  const stack = (r.stack && typeof r.stack === "object" ? r.stack : {}) as Record<string, unknown>;
  const entities = Array.isArray(r.entities)
    ? r.entities
        .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
        .map((e) => ({
          name: String(e.name || "Entity").slice(0, 40),
          fields: Array.isArray(e.fields) ? e.fields.map((f) => String(f).slice(0, 40)).slice(0, 12) : ["id"],
        }))
        .slice(0, 8)
    : d.entities;
  const pick = (k: string, fb: string) => (typeof r[k] === "string" && r[k] ? String(r[k]).slice(0, 500) : fb);
  const pickArr = (k: string, fb: string[]) =>
    Array.isArray(r[k]) ? (r[k] as unknown[]).map((v) => String(v).slice(0, 80)).filter(Boolean).slice(0, 12) : fb;
  const name = pick("name", d.name).slice(0, 60);
  return {
    name,
    slug: slugify(typeof r.slug === "string" && r.slug ? r.slug : name),
    summary: pick("summary", d.summary),
    audience: pick("audience", d.audience),
    problem: pick("problem", d.problem),
    roles: pickArr("roles", d.roles),
    modules: pickArr("modules", d.modules),
    pages: pickArr("pages", d.pages),
    entities: entities.length ? entities : d.entities,
    stack: {
      framework: typeof stack.framework === "string" ? stack.framework : d.stack.framework,
      database: typeof stack.database === "string" ? stack.database : d.stack.database,
      auth: typeof stack.auth === "string" ? stack.auth : d.stack.auth,
      styling: typeof stack.styling === "string" ? stack.styling : d.stack.styling,
      payments: typeof stack.payments === "string" ? stack.payments : d.stack.payments,
    },
    constraints: pickArr("constraints", d.constraints),
    openQuestions: pickArr("openQuestions", d.openQuestions),
  };
}

export function specPrompt(prompt: string, mode: BuilderMode) {
  const base = defaultSpec(prompt, mode);
  return [
    "Tu es l'architecte produit de NETERO. A partir du besoin utilisateur, produis UNIQUEMENT un JSON valide (sans markdown) décrivant une application SaaS réaliste.",
    "Schéma JSON attendu: {\"name\",\"slug\",\"summary\",\"audience\",\"problem\",\"roles\":[...],\"modules\":[...],\"pages\":[...],\"entities\":[{\"name\",\"fields\":[...]}],\"stack\":{\"framework\",\"database\",\"auth\",\"styling\",\"payments\"},\"constraints\":[...]}",
    "Règles: noms courts, 3-8 modules, 4-8 pages, 2-5 entités, stack cohérente (Next.js App Router + TypeScript). Réponds en français pour les textes.",
    `Mode: ${mode === "beginner" ? "non-développeur (simple, métier)" : "développeur (technique, précis)"}.`,
    `Brouillon par défaut (à améliorer): ${JSON.stringify(base)}`,
    `Besoin utilisateur:\n${prompt}`,
  ].join("\n\n");
}

export async function buildSpecWithAI(prompt: string, mode: BuilderMode): Promise<{ spec: AppSpec; model: string; usedAi: boolean }> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const fallback = { spec: defaultSpec(prompt, mode), model: "netero-spec-fallback", usedAi: false };
  if (!apiKey) return fallback;
  const model = process.env.OPENAI_CHAT_MODEL?.trim() || "openai/gpt-4o-mini";
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Tu produis uniquement du JSON valide." },
          { role: "user", content: specPrompt(prompt, mode) },
        ],
      }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content ?? "";
    const json = JSON.parse(content) as unknown;
    return { spec: normalizeSpec(json, prompt, mode), model, usedAi: true };
  } catch {
    return fallback;
  }
}

export function generateProjectFiles(spec: AppSpec): Array<{ path: string; content: string }> {
  const entitiesTs = spec.entities
    .map(
      (e) =>
        `export interface ${e.name} {\n${e.fields.map((f) => `  ${f}: string;`).join("\n")}\n}`
    )
    .join("\n\n");

  const readme = `# ${spec.name}

${spec.summary}

## Cible
${spec.audience}

## Problème
${spec.problem}

## Modules
${spec.modules.map((m) => `- ${m}`).join("\n")}

## Pages
${spec.pages.map((p) => `- ${p}`).join("\n")}

## Stack
- Framework: ${spec.stack.framework}
- Base de données: ${spec.stack.database}
- Auth: ${spec.stack.auth}
- UI: ${spec.stack.styling}
- Paiements: ${spec.stack.payments}

## Démarrage
\`\`\`bash
npm install
cp .env.example .env.local
npm run dev
\`\`\`

Généré par NETERO AI Builder.
`;

  const pkg = {
    name: spec.slug,
    version: "0.1.0",
    private: true,
    scripts: { dev: "next dev", build: "next build", start: "next start", lint: "next lint" },
    dependencies: { next: "15.0.0", react: "19.0.0", "react-dom": "19.0.0" },
    devDependencies: { typescript: "^5", "@types/node": "^20", "@types/react": "^19", tailwindcss: "^4" },
  };

  const layout = `import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: ${JSON.stringify(spec.name)}, description: ${JSON.stringify(spec.summary)} };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-slate-950 text-slate-50 antialiased">{children}</body>
    </html>
  );
}
`;

  const page = `import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-start justify-center gap-6 px-6 py-16">
      <p className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-sm text-amber-300">Généré par NETERO</p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">${spec.name}</h1>
      <p className="max-w-2xl text-lg text-slate-300">${spec.summary.replace(/`/g, "'")}</p>
      <div className="flex gap-3">
        <Link href="/dashboard" className="rounded-lg bg-amber-400 px-5 py-3 font-semibold text-slate-950">Ouvrir le dashboard</Link>
        <Link href="/connexion" className="rounded-lg border border-slate-700 px-5 py-3 font-semibold">Se connecter</Link>
      </div>
      <ul className="mt-6 grid gap-2 text-slate-300 sm:grid-cols-2">
        ${spec.modules.map((m) => `<li key=${JSON.stringify(m)} className="rounded-lg border border-slate-800 bg-slate-900/50 px-4 py-3">${m}</li>`).join("\n        ")}
      </ul>
    </main>
  );
}
`;

  const dashboard = `export default function DashboardPage() {
  const modules = ${JSON.stringify(spec.modules)};
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold">Dashboard — ${spec.name}</h1>
      <p className="mt-2 text-slate-400">${spec.summary.replace(/`/g, "'")}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => (
          <div key={m} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="text-sm text-amber-300">Module</div>
            <div className="mt-2 text-lg font-semibold">{m}</div>
            <p className="mt-2 text-sm text-slate-400">Module prêt à connecter à votre base de données.</p>
          </div>
        ))}
      </div>
    </main>
  );
}
`;

  const login = `export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-2xl font-bold">Connexion</h1>
        <p className="mt-2 text-sm text-slate-400">Connectez-vous à ${spec.name}.</p>
        <form className="mt-6 space-y-4">
          <input className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" placeholder="Email" type="email" />
          <input className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" placeholder="Mot de passe" type="password" />
          <button className="w-full rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950" type="button">Se connecter</button>
        </form>
      </div>
    </main>
  );
}
`;

  const globals = `@import "tailwindcss";
body { font-family: system-ui, sans-serif; }
`;

  const envExample = `# ${spec.name}
NEXT_PUBLIC_APP_URL=http://localhost:3000
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Stripe (optionnel)
STRIPE_SECRET_KEY=
`;

  const specJson = JSON.stringify(spec, null, 2);

  return [
    { path: "README.md", content: readme },
    { path: "package.json", content: JSON.stringify(pkg, null, 2) + "\n" },
    { path: "tsconfig.json", content: JSON.stringify({ compilerOptions: { target: "ES2017", lib: ["dom", "dom.iterable", "esnext"], strict: true, noEmit: true, esModuleInterop: true, module: "esnext", moduleResolution: "bundler", resolveJsonModule: true, isolatedModules: true, jsx: "preserve", incremental: true, paths: { "@/*": ["./src/*"] } }, include: ["**/*.ts", "**/*.tsx"], exclude: ["node_modules"] }, null, 2) + "\n" },
    { path: "next.config.ts", content: `import type { NextConfig } from "next";\nconst nextConfig: NextConfig = {};\nexport default nextConfig;\n` },
    { path: ".env.example", content: envExample },
    { path: ".gitignore", content: "node_modules\n.next\n.env*\n" },
    { path: "netero.spec.json", content: specJson + "\n" },
    { path: "src/types/index.ts", content: entitiesTs + "\n" },
    { path: "src/app/globals.css", content: globals },
    { path: "src/app/layout.tsx", content: layout },
    { path: "src/app/page.tsx", content: page },
    { path: "src/app/connexion/page.tsx", content: login },
    { path: "src/app/dashboard/page.tsx", content: dashboard },
  ];
}

export async function getAuthedContext() {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id,email,role,plan,status,credits").eq("id", user.id).maybeSingle();
  return { supabase, user, profile: profile as { id: string; email: string | null; role: string; plan: string; status: string; credits: number } | null };
}

export function canUseGenerator(profile: { plan: string; status: string; credits: number } | null) {
  if (!profile) return { ok: false, reason: "Profil introuvable." };
  if (profile.status !== "active") return { ok: false, reason: "Compte inactif." };
  if (profile.credits < GENERATION_COST && profile.plan === "free") return { ok: false, reason: `Crédits insuffisants (${profile.credits}/${GENERATION_COST}).` };
  if (profile.credits < GENERATION_COST) return { ok: false, reason: `Crédits insuffisants (${profile.credits}/${GENERATION_COST}).` };
  return { ok: true as const, reason: "" };
}

export function safeFileList(files: unknown): Array<{ path: string; content: string }> {
  if (!Array.isArray(files)) return [];
  return files
    .filter((f): f is { path: string; content: string } => !!f && typeof (f as any).path === "string" && typeof (f as any).content === "string")
    .map((f) => ({ path: f.path, content: f.content }))
    .slice(0, 200);
}
