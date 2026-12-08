import type { BoilerplateSpec, RecipeId } from "./schema";

export interface BoilerplateRecipe {
  id: RecipeId;
  label: string;
  category: BoilerplateSpec["category"];
  baseFiles: string[];
  requiredFiles: string[];
  promptGuidance: string;
}

const COMMON_REQUIRED = [
  "package.json",
  "tsconfig.json",
  "next.config.ts",
  "README.md",
  ".env.example",
  "src/app/layout.tsx",
  "src/app/page.tsx",
];

const COMMON_GUIDANCE = [
  "Use Next.js App Router, TypeScript strict, Tailwind CSS v4 conventions.",
  "Generate a production-oriented starter, not a toy demo.",
  "No secrets, no external API calls in generated code, no TODO placeholders in core files.",
  "Keep code simple, typed, and buildable.",
];

export const SAAS_STARTER_RECIPE: BoilerplateRecipe = {
  id: "saas-starter",
  label: "SaaS multi-tenant (Next.js 16)",
  category: "SaaS",
  baseFiles: [
    ...COMMON_REQUIRED,
    "src/app/globals.css",
    "src/lib/utils.ts",
    "src/components/app-shell.tsx",
    "src/app/dashboard/page.tsx",
  ],
  requiredFiles: [...COMMON_REQUIRED],
  promptGuidance: [
    ...COMMON_GUIDANCE,
    "Include a tenant-aware dashboard shell placeholder, auth-ready structure, and clear env vars.",
    "Model organizations/workspaces so the app can become multi-tenant.",
  ].join("\n"),
};

export const ECOMMERCE_HEADLESS_RECIPE: BoilerplateRecipe = {
  id: "ecommerce-headless",
  label: "E-commerce headless (Next.js 16)",
  category: "E-commerce",
  baseFiles: [
    ...COMMON_REQUIRED,
    "src/app/globals.css",
    "src/app/products/page.tsx",
    "src/app/products/[slug]/page.tsx",
    "src/lib/catalog.ts",
    "src/components/product-card.tsx",
  ],
  requiredFiles: [...COMMON_REQUIRED, "src/app/products/page.tsx"],
  promptGuidance: [
    ...COMMON_GUIDANCE,
    "Build a headless storefront: product catalog, product detail route, cart-ready types.",
    "Keep the commerce backend abstract so it can plug into Stripe, Shopify or Medusa later.",
  ].join("\n"),
};

export const AI_COPILOT_RECIPE: BoilerplateRecipe = {
  id: "ai-copilot",
  label: "IA / Copilote (Next.js 16)",
  category: "IA & Copilotes",
  baseFiles: [
    ...COMMON_REQUIRED,
    "src/app/globals.css",
    "src/app/api/chat/route.ts",
    "src/components/copilot.tsx",
    "src/lib/ai.ts",
  ],
  requiredFiles: [...COMMON_REQUIRED, "src/app/api/chat/route.ts"],
  promptGuidance: [
    ...COMMON_GUIDANCE,
    "Build a streaming-ready copilot: chat UI, API route handler, provider abstraction.",
    "Never hardcode API keys: read them from environment variables.",
  ].join("\n"),
};

export const API_MICROSERVICES_RECIPE: BoilerplateRecipe = {
  id: "api-microservices",
  label: "API / Micro-services (Next.js 16)",
  category: "Micro-services",
  baseFiles: [
    ...COMMON_REQUIRED,
    "src/app/api/health/route.ts",
    "src/app/api/v1/items/route.ts",
    "src/lib/service.ts",
  ],
  requiredFiles: [...COMMON_REQUIRED, "src/app/api/health/route.ts"],
  promptGuidance: [
    ...COMMON_GUIDANCE,
    "Expose versioned route handlers (/api/v1/...), a health endpoint, and typed service helpers.",
    "Favor a modular structure that can be split into separate services later.",
  ].join("\n"),
};

export const RECIPES: BoilerplateRecipe[] = [
  SAAS_STARTER_RECIPE,
  ECOMMERCE_HEADLESS_RECIPE,
  AI_COPILOT_RECIPE,
  API_MICROSERVICES_RECIPE,
];

const RECIPE_BY_CATEGORY: Record<BoilerplateSpec["category"], RecipeId> = {
  SaaS: "saas-starter",
  "E-commerce": "ecommerce-headless",
  "IA & Copilotes": "ai-copilot",
  "Micro-services": "api-microservices",
};

export function resolveRecipe(spec: BoilerplateSpec): BoilerplateRecipe {
  const id = RECIPE_BY_CATEGORY[spec.category] ?? "saas-starter";
  return RECIPES.find((recipe) => recipe.id === id) ?? SAAS_STARTER_RECIPE;
}

export function getRecipe(id: RecipeId): BoilerplateRecipe {
  return RECIPES.find((recipe) => recipe.id === id) ?? SAAS_STARTER_RECIPE;
}
