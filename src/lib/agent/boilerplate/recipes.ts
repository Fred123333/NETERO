import type { BoilerplateSpec } from "./schema";

export interface BoilerplateRecipe {
  id: "saas-starter";
  label: string;
  baseFiles: string[];
  requiredFiles: string[];
  promptGuidance: string;
}

export const SAAS_STARTER_RECIPE: BoilerplateRecipe = {
  id: "saas-starter",
  label: "SaaS Starter (Next.js 16)",
  baseFiles: [
    "package.json",
    "tsconfig.json",
    "next.config.ts",
    ".gitignore",
    "README.md",
    ".env.example",
    "src/app/globals.css",
    "src/app/layout.tsx",
    "src/app/page.tsx",
    "src/lib/utils.ts",
  ],
  requiredFiles: [
    "package.json",
    "tsconfig.json",
    "next.config.ts",
    "README.md",
    ".env.example",
    "src/app/layout.tsx",
    "src/app/page.tsx",
  ],
  promptGuidance: [
    "Use Next.js App Router, TypeScript strict, Tailwind CSS v4 conventions.",
    "Generate a production-oriented SaaS starter, not a toy demo.",
    "Include auth-ready structure, dashboard shell placeholder, and clear env vars.",
    "No secrets, no external API calls in generated code, no TODO placeholders in core files.",
    "Keep code simple, typed, and buildable.",
  ].join("\n"),
};

export function resolveRecipe(spec: BoilerplateSpec): BoilerplateRecipe {
  void spec;
  return SAAS_STARTER_RECIPE;
}