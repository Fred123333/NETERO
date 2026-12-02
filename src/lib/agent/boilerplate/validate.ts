import type { BoilerplateBlueprint, BoilerplateFile } from "./schema";
import type { BoilerplateRecipe } from "./recipes";

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

const FORBIDDEN_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, reason: "private key material" },
  { pattern: /\bAKIA[0-9A-Z]{16}\b/, reason: "AWS access key pattern" },
  { pattern: /\bsk_live_[a-zA-Z0-9]+\b/, reason: "Stripe live secret pattern" },
];

export function validateGeneratedFiles(
  blueprint: BoilerplateBlueprint,
  files: BoilerplateFile[],
  recipe: BoilerplateRecipe
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const paths = new Set(files.map((f) => f.path));

  for (const required of recipe.requiredFiles) {
    if (!paths.has(required)) errors.push(`Missing required file: ${required}`);
  }

  for (const planned of blueprint.files) {
    if (!paths.has(planned.path)) warnings.push(`Planned file not generated: ${planned.path}`);
  }

  for (const file of files) {
    if (!file.path || file.path.includes("..") || file.path.startsWith("/")) {
      errors.push(`Invalid file path: ${file.path}`);
    }
    if (!file.content.trim()) errors.push(`Empty file: ${file.path}`);
    if (file.content.length > 200_000) errors.push(`File too large: ${file.path}`);
    for (const { pattern, reason } of FORBIDDEN_PATTERNS) {
      if (pattern.test(file.content)) errors.push(`Forbidden content (${reason}) in ${file.path}`);
    }
    if (file.path.endsWith(".json")) {
      try {
        JSON.parse(file.content);
      } catch {
        errors.push(`Invalid JSON: ${file.path}`);
      }
    }
  }

  const pkg = files.find((f) => f.path === "package.json");
  if (pkg) {
    try {
      const parsed = JSON.parse(pkg.content) as { name?: string; scripts?: Record<string, string> };
      if (!parsed.name) warnings.push("package.json missing name");
      if (!parsed.scripts?.build) warnings.push("package.json missing build script");
    } catch {
      // already reported
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}