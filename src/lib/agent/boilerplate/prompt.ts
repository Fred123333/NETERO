import type { BoilerplateBlueprint, BoilerplateSpec } from "./schema";
import type { BoilerplateRecipe } from "./recipes";

export function blueprintSystemPrompt(recipe: BoilerplateRecipe): string {
  return [
    "You are NETERO Boilerplate Forge, a senior software architect.",
    "Produce a precise, buildable boilerplate blueprint as structured JSON.",
    "Only include files that are necessary for a working starter.",
    "Prefer conventional Next.js App Router paths under src/.",
    recipe.promptGuidance,
  ].join("\n");
}

export function blueprintUserPrompt(spec: BoilerplateSpec): string {
  return [
    `Create a blueprint for this boilerplate:`,
    `Title: ${spec.title}`,
    `Slug: ${spec.slug}`,
    `Category: ${spec.category}`,
    `Description: ${spec.description}`,
    `Target audience: ${spec.targetAudience}`,
    `Features: ${spec.features.join(", ")}`,
    `Preferred stack: ${spec.stack.join(", ")}`,
    "Recipe: saas-starter (Next.js 16, TypeScript, Tailwind).",
    "Return a coherent file list with clear purposes and acceptance criteria.",
  ].join("\n");
}

export function fileSystemPrompt(recipe: BoilerplateRecipe): string {
  return [
    "You are NETERO Boilerplate Forge, a senior full-stack engineer.",
    "Generate exactly one file at a time.",
    "Return ONLY the raw file content. No markdown fences, no explanations.",
    "Code must be complete, typed, and consistent with the blueprint.",
    recipe.promptGuidance,
  ].join("\n");
}

export function fileUserPrompt(spec: BoilerplateSpec, blueprint: BoilerplateBlueprint, path: string, purpose: string, previousFiles: { path: string; content: string }[]): string {
  const context = previousFiles
    .slice(-6)
    .map((f) => `--- ${f.path} ---\n${f.content.slice(0, 4000)}`)
    .join("\n\n");
  return [
    `Project: ${spec.title} (${spec.slug})`,
    `Summary: ${blueprint.summary}`,
    `Dependencies: ${blueprint.dependencies.join(", ")}`,
    `Env vars: ${blueprint.envVars.map((e) => e.name).join(", ") || "none"}`,
    `Target file: ${path}`,
    `Purpose: ${purpose}`,
    context ? `Relevant existing files:\n${context}` : "No existing files yet.",
    "Generate the full content for the target file only.",
  ].join("\n\n");
}