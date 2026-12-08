import ts from "typescript";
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

const SCRIPT_EXTENSIONS = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const IMPORT_PATTERN = /(?:from\s+|import\s*\(\s*)["']([^"']+)["']/g;

function normalizePath(path: string): string {
  const parts: string[] = [];
  for (const segment of path.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") parts.pop();
    else parts.push(segment);
  }
  return parts.join("/");
}

function resolveRelativeImport(fromPath: string, specifier: string, paths: Set<string>): boolean {
  const dir = fromPath.includes("/") ? fromPath.slice(0, fromPath.lastIndexOf("/")) : "";
  const base = normalizePath(dir ? `${dir}/${specifier}` : specifier);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.mjs`,
    `${base}.cjs`,
    `${base}.css`,
    `${base}.json`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
    `${base}/index.js`,
    `${base}/index.jsx`,
  ];
  return candidates.some((candidate) => paths.has(candidate));
}

function checkSyntax(file: BoilerplateFile, errors: string[]): void {
  const compilerOptions: ts.CompilerOptions = {
    jsx: ts.JsxEmit.Preserve,
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowJs: true,
    noEmit: true,
  };

  const result = ts.transpileModule(file.content, {
    compilerOptions,
    fileName: file.path,
    reportDiagnostics: true,
  });

  for (const diagnostic of result.diagnostics ?? []) {
    if (diagnostic.category !== ts.DiagnosticCategory.Error) continue;
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, " ");
    errors.push(`TypeScript syntax error (TS${diagnostic.code}) in ${file.path}: ${message}`);
  }
}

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
    if (SCRIPT_EXTENSIONS.test(file.path)) {
      checkSyntax(file, errors);
      for (const match of file.content.matchAll(IMPORT_PATTERN)) {
        const specifier = match[1];
        if (specifier.startsWith(".") && !resolveRelativeImport(file.path, specifier, paths)) {
          warnings.push(`Unresolved relative import "${specifier}" in ${file.path}`);
        }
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
