import { createOpenAI } from "@ai-sdk/openai";
import { generateObject, generateText } from "ai";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { buildBoilerplateZip } from "./package";
import { blueprintSystemPrompt, blueprintUserPrompt, fileSystemPrompt, fileUserPrompt } from "./prompt";
import { resolveRecipe } from "./recipes";
import { blueprintSchema, boilerplateSpecSchema, type BoilerplateBlueprint, type BoilerplateFile, type BoilerplateSpec } from "./schema";
import { validateGeneratedFiles } from "./validate";
import {
  consumeCredits,
  estimateCost,
  estimateReservation,
  recordReservation,
  refundCredits,
  reserveCredits,
  settleLedger,
  type TokenUsage,
} from "./credits";

type DbClient = Awaited<ReturnType<typeof createClient>>;

export type JobStatus = "queued" | "planning" | "generating" | "validating" | "packaging" | "done" | "failed";

export type BoilerplateProgressEvent =
  | { type: "job"; jobId: string }
  | { type: "status"; status: JobStatus }
  | { type: "log"; message: string }
  | { type: "blueprint"; summary: string; files: string[] }
  | { type: "file"; path: string; index: number; total: number }
  | { type: "done"; jobId: string; artifactPath: string; fileCount: number };

export interface RunBoilerplateOptions {
  supabase?: DbClient;
  onEvent?: (event: BoilerplateProgressEvent) => void;
  billable?: boolean;
}

export interface BoilerplateJobRow {
  id: string;
  status: JobStatus;
  spec: BoilerplateSpec;
  blueprint: BoilerplateBlueprint | null;
  recipe: string;
  model: string;
  file_count: number;
  artifact_path: string | null;
  error: string | null;
  logs: string[];
  created_at: string;
  updated_at: string;
}

export function getModel() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY manquante.");
  const provider = createOpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    headers: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://netero.app",
      "X-OpenRouter-Title": "Netero Boilerplate Forge",
    },
  });
  const modelId = process.env.OPENAI_CHAT_MODEL?.trim() || "openai/gpt-4o-mini";
  return provider.chat(modelId as Parameters<typeof provider.chat>[0]);
}

function addUsage(total: TokenUsage, usage: TokenUsage | undefined): TokenUsage {
  return {
    inputTokens: total.inputTokens + (usage?.inputTokens ?? 0),
    outputTokens: total.outputTokens + (usage?.outputTokens ?? 0),
  };
}

async function updateJob(supabase: DbClient, jobId: string, patch: Record<string, unknown>) {
  const { error } = await supabase.from("boilerplate_jobs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", jobId);
  if (error) throw new Error(`Job update failed: ${error.message}`);
}

async function appendLog(
  supabase: DbClient,
  jobId: string,
  message: string,
  onEvent?: (event: BoilerplateProgressEvent) => void
) {
  const { data } = await supabase.from("boilerplate_jobs").select("logs").eq("id", jobId).single();
  const logs = Array.isArray((data as { logs?: unknown[] } | null)?.logs)
    ? ((data as { logs: unknown[] }).logs.map(String))
    : [];
  logs.push(`[${new Date().toISOString()}] ${message}`);
  await updateJob(supabase, jobId, { logs: logs.slice(-200) });
  onEvent?.({ type: "log", message });
}

function sanitizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.\.+/g, "").trim();
}

function deterministicFiles(spec: BoilerplateSpec, blueprint: BoilerplateBlueprint): BoilerplateFile[] {
  const pkg = {
    name: spec.slug,
    version: "0.1.0",
    private: true,
    scripts: { dev: "next dev", build: "next build", start: "next start", lint: "eslint" },
    dependencies: Object.fromEntries(blueprint.dependencies.map((d) => [d, "latest"])),
    devDependencies: Object.fromEntries((blueprint.devDependencies.length ? blueprint.devDependencies : ["typescript", "@types/node", "@types/react", "@types/react-dom", "tailwindcss", "@tailwindcss/postcss", "eslint", "eslint-config-next"]).map((d) => [d, "latest"])),
  };
  const tsconfig = {
    compilerOptions: {
      target: "ES2017", lib: ["dom", "dom.iterable", "esnext"], allowJs: true, skipLibCheck: true, strict: true, noEmit: true,
      esModuleInterop: true, module: "esnext", moduleResolution: "bundler", resolveJsonModule: true, isolatedModules: true,
      jsx: "preserve", incremental: true, plugins: [{ name: "next" }], paths: { "@/*": ["./src/*"] },
    },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
    exclude: ["node_modules"],
  };
  const envExample = blueprint.envVars.length
    ? blueprint.envVars.map((v) => `${v.name}=\n# ${v.description}${v.required ? " (required)" : ""}`).join("\n\n") + "\n"
    : "# Add your environment variables here\n";
  const gitignore = [".next/", "node_modules/", ".env*", "!.env.example", "dist/", "*.log"].join("\n") + "\n";
  return [
    { path: "package.json", content: JSON.stringify(pkg, null, 2) + "\n" },
    { path: "tsconfig.json", content: JSON.stringify(tsconfig, null, 2) + "\n" },
    { path: "next.config.ts", content: `import type { NextConfig } from "next";\n\nconst nextConfig: NextConfig = {};\n\nexport default nextConfig;\n` },
    { path: ".gitignore", content: gitignore },
    { path: ".env.example", content: envExample },
  ];
}

async function generateBlueprint(spec: BoilerplateSpec): Promise<{ blueprint: BoilerplateBlueprint; usage: TokenUsage }> {
  const recipe = resolveRecipe(spec);
  const model = getModel();
  const result = await generateObject({
    model,
    schema: blueprintSchema,
    system: blueprintSystemPrompt(recipe),
    prompt: blueprintUserPrompt(spec, recipe),
    temperature: 0.2,
  });
  const bp = result.object;
  bp.recipe = recipe.id;
  const required = recipe.requiredFiles.filter((p) => !bp.files.some((f) => sanitizePath(f.path) === p));
  for (const path of required) {
    bp.files.push({ path, purpose: `Required ${path} for a buildable starter`, kind: path.endsWith(".json") || path.startsWith(".") ? "config" : "app" });
  }
  bp.files = bp.files
    .map((f) => ({ ...f, path: sanitizePath(f.path) }))
    .filter((f) => f.path && !f.path.endsWith("/"))
    .slice(0, 30);
  return {
    blueprint: bp,
    usage: { inputTokens: result.usage?.inputTokens ?? 0, outputTokens: result.usage?.outputTokens ?? 0 },
  };
}

async function generateFiles(
  supabase: DbClient,
  spec: BoilerplateSpec,
  blueprint: BoilerplateBlueprint,
  jobId: string,
  onEvent?: (event: BoilerplateProgressEvent) => void
): Promise<{ files: BoilerplateFile[]; usage: TokenUsage }> {
  const recipe = resolveRecipe(spec);
  const model = getModel();
  const files: BoilerplateFile[] = deterministicFiles(spec, blueprint);
  const deterministicPaths = new Set(files.map((f) => f.path));
  const planned = blueprint.files.filter((f) => !deterministicPaths.has(f.path));
  let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

  for (const [index, plannedFile] of planned.entries()) {
    onEvent?.({ type: "file", path: plannedFile.path, index: index + 1, total: planned.length });
    await appendLog(supabase, jobId, `Generating ${plannedFile.path}`, onEvent);
    const result = await generateText({
      model,
      system: fileSystemPrompt(recipe),
      prompt: fileUserPrompt(spec, blueprint, plannedFile.path, plannedFile.purpose, files),
      temperature: 0.2,
    });
    usage = addUsage(usage, {
      inputTokens: result.usage?.inputTokens ?? 0,
      outputTokens: result.usage?.outputTokens ?? 0,
    });
    const content = result.text.replace(/^```[a-zA-Z]*\n?/, "").replace(/\n?```$/, "").trimEnd() + "\n";
    files.push({ path: plannedFile.path, content });
  }
  return { files, usage };
}

export async function runBoilerplateJob(jobId: string, options: RunBoilerplateOptions = {}): Promise<void> {
  const supabase = options.supabase ?? (await createClient());
  const onEvent = options.onEvent;
  const billable = options.billable ?? false;
  const { data, error } = await supabase.from("boilerplate_jobs").select("*").eq("id", jobId).single();
  if (error || !data) throw new Error(error?.message || "Job not found");

  const job = data as { spec: unknown; user_id: string; model: string };
  const spec = boilerplateSpecSchema.parse(job.spec);
  let reserved = 0;
  let settled = false;
  let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

  try {
    await updateJob(supabase, jobId, { status: "planning", started_at: new Date().toISOString(), error: null });
    onEvent?.({ type: "status", status: "planning" });
    await appendLog(supabase, jobId, "Planning blueprint", onEvent);
    const plan = await generateBlueprint(spec);
    const blueprint = plan.blueprint;
    usage = addUsage(usage, plan.usage);
    await updateJob(supabase, jobId, { blueprint, status: "generating" });
    onEvent?.({ type: "status", status: "generating" });
    onEvent?.({ type: "blueprint", summary: blueprint.summary, files: blueprint.files.map((file) => file.path) });

    if (billable) {
      const estimate = await estimateReservation(supabase, job.model, blueprint.files.length);
      const ok = await reserveCredits(supabase, job.user_id, estimate.credits);
      if (!ok) throw new Error("Crédits insuffisants pour lancer la génération.");
      reserved = estimate.credits;
      await recordReservation(supabase, job.user_id, jobId, reserved);
      await updateJob(supabase, jobId, { credits_reserved: reserved });
    }

    await appendLog(supabase, jobId, `Generating ${blueprint.files.length} files`, onEvent);
    const generated = await generateFiles(supabase, spec, blueprint, jobId, onEvent);
    const files = generated.files;
    usage = addUsage(usage, generated.usage);
    await updateJob(supabase, jobId, { status: "validating", file_count: files.length });
    onEvent?.({ type: "status", status: "validating" });

    await appendLog(supabase, jobId, "Validating files", onEvent);
    const recipe = resolveRecipe(spec);
    const validation = validateGeneratedFiles(blueprint, files, recipe);
    if (validation.warnings.length) await appendLog(supabase, jobId, `Warnings: ${validation.warnings.join(" | ")}`, onEvent);
    if (!validation.ok) throw new Error(validation.errors.join("; "));

    await updateJob(supabase, jobId, { status: "packaging" });
    onEvent?.({ type: "status", status: "packaging" });
    await appendLog(supabase, jobId, "Packaging ZIP", onEvent);
    const zip = buildBoilerplateZip(files);
    const artifactPath = `jobs/${jobId}/${spec.slug}.zip`;
    const upload = await supabase.storage.from("boilerplates").upload(artifactPath, zip, {
      contentType: "application/zip",
      upsert: true,
    });
    if (upload.error) throw new Error(`Storage upload failed: ${upload.error.message}`);

    const fileRows = files.map((f) => ({ job_id: jobId, path: f.path, content: f.content, bytes: Buffer.byteLength(f.content, "utf8") }));
    const { error: fileInsertError } = await supabase.from("boilerplate_job_files").upsert(fileRows, { onConflict: "job_id,path" });
    if (fileInsertError) throw new Error(`File save failed: ${fileInsertError.message}`);

    const actual = await estimateCost(supabase, job.model, usage);
    if (billable && reserved > 0) {
      if (actual.credits > reserved) {
        try {
          await consumeCredits(supabase, job.user_id, actual.credits - reserved);
        } catch {
          void 0;
        }
      } else if (actual.credits < reserved) {
        await refundCredits(supabase, job.user_id, reserved - actual.credits);
      }
      await settleLedger(supabase, jobId, "consumed", actual.credits);
      settled = true;
    }

    await updateJob(supabase, jobId, {
      status: "done",
      artifact_path: artifactPath,
      finished_at: new Date().toISOString(),
      credits_reserved: billable ? actual.credits : 0,
      cost_estimate: actual.costUsd,
      tokens_input: usage.inputTokens,
      tokens_output: usage.outputTokens,
    });
    await appendLog(supabase, jobId, "Done", onEvent);
    onEvent?.({ type: "done", jobId, artifactPath, fileCount: files.length });
  } catch (err) {
    if (billable && reserved > 0 && !settled) {
      try {
        await refundCredits(supabase, job.user_id, reserved);
        await settleLedger(supabase, jobId, "refunded", reserved);
      } catch {
        void 0;
      }
    }
    const message = err instanceof Error ? err.message : "Unknown error";
    await updateJob(supabase, jobId, { status: "failed", error: message, finished_at: new Date().toISOString() });
    await appendLog(supabase, jobId, `Failed: ${message}`, onEvent);
    throw err;
  }
}

export async function createBoilerplateJob(
  specInput: unknown,
  userId: string,
  options: { supabase?: DbClient } = {}
): Promise<string> {
  const spec = boilerplateSpecSchema.parse(specInput);
  const recipe = resolveRecipe(spec);
  const supabase = options.supabase ?? (await createClient());
  const modelId = process.env.OPENAI_CHAT_MODEL?.trim() || "openai/gpt-4o-mini";
  const { data, error } = await supabase
    .from("boilerplate_jobs")
    .insert({
      user_id: userId,
      status: "queued",
      spec,
      recipe: recipe.id,
      model: modelId,
      logs: [`[${new Date().toISOString()}] Job created`],
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message || "Failed to create job");
  return (data as { id: string }).id;
}

export const boilerplateJobSpecInputSchema = z.object({
  title: z.string(),
  slug: z.string(),
  category: z.string(),
  description: z.string(),
  targetAudience: z.string(),
  features: z.array(z.string()),
  stack: z.array(z.string()),
});
