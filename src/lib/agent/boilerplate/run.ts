import { createOpenAI } from "@ai-sdk/openai";
import { generateObject, generateText } from "ai";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { buildBoilerplateZip } from "./package";
import { blueprintSystemPrompt, blueprintUserPrompt, fileSystemPrompt, fileUserPrompt } from "./prompt";
import { resolveRecipe } from "./recipes";
import { blueprintSchema, boilerplateSpecSchema, type BoilerplateBlueprint, type BoilerplateFile, type BoilerplateSpec } from "./schema";
import { validateGeneratedFiles } from "./validate";

type JobStatus = "queued" | "planning" | "generating" | "validating" | "packaging" | "done" | "failed";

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

function getModel() {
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

async function updateJob(jobId: string, patch: Record<string, unknown>) {
  const supabase = await createClient();
  const { error } = await supabase.from("boilerplate_jobs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", jobId);
  if (error) throw new Error(`Job update failed: ${error.message}`);
}

async function appendLog(jobId: string, message: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("boilerplate_jobs").select("logs").eq("id", jobId).single();
  const logs = Array.isArray((data as { logs?: unknown[] } | null)?.logs)
    ? ((data as { logs: unknown[] }).logs.map(String))
    : [];
  logs.push(`[${new Date().toISOString()}] ${message}`);
  await updateJob(jobId, { logs: logs.slice(-200) });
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

async function generateBlueprint(spec: BoilerplateSpec): Promise<BoilerplateBlueprint> {
  const recipe = resolveRecipe(spec);
  const model = getModel();
  const result = await generateObject({
    model,
    schema: blueprintSchema,
    system: blueprintSystemPrompt(recipe),
    prompt: blueprintUserPrompt(spec),
    temperature: 0.2,
  });
  const bp = result.object;
  const required = recipe.requiredFiles.filter((p) => !bp.files.some((f) => sanitizePath(f.path) === p));
  for (const path of required) {
    bp.files.push({ path, purpose: `Required ${path} for a buildable starter`, kind: path.endsWith(".json") || path.startsWith(".") ? "config" : "app" });
  }
  bp.files = bp.files
    .map((f) => ({ ...f, path: sanitizePath(f.path) }))
    .filter((f) => f.path && !f.path.endsWith("/"))
    .slice(0, 30);
  return bp;
}

async function generateFiles(spec: BoilerplateSpec, blueprint: BoilerplateBlueprint, jobId: string): Promise<BoilerplateFile[]> {
  const recipe = resolveRecipe(spec);
  const model = getModel();
  const files: BoilerplateFile[] = deterministicFiles(spec, blueprint);
  const deterministicPaths = new Set(files.map((f) => f.path));
  const planned = blueprint.files.filter((f) => !deterministicPaths.has(f.path));

  for (const plannedFile of planned) {
    await appendLog(jobId, `Generating ${plannedFile.path}`);
    const { text } = await generateText({
      model,
      system: fileSystemPrompt(recipe),
      prompt: fileUserPrompt(spec, blueprint, plannedFile.path, plannedFile.purpose, files),
      temperature: 0.2,
    });
    const content = text.replace(/^```[a-zA-Z]*\n?/, "").replace(/\n?```$/, "").trimEnd() + "\n";
    files.push({ path: plannedFile.path, content });
  }
  return files;
}

export async function runBoilerplateJob(jobId: string): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("boilerplate_jobs").select("*").eq("id", jobId).single();
  if (error || !data) throw new Error(error?.message || "Job not found");

  const spec = boilerplateSpecSchema.parse((data as { spec: unknown }).spec);

  try {
    await updateJob(jobId, { status: "planning", started_at: new Date().toISOString(), error: null });
    await appendLog(jobId, "Planning blueprint");
    const blueprint = await generateBlueprint(spec);
    await updateJob(jobId, { blueprint, status: "generating" });

    await appendLog(jobId, `Generating ${blueprint.files.length} files`);
    const files = await generateFiles(spec, blueprint, jobId);
    await updateJob(jobId, { status: "validating", file_count: files.length });

    await appendLog(jobId, "Validating files");
    const recipe = resolveRecipe(spec);
    const validation = validateGeneratedFiles(blueprint, files, recipe);
    if (validation.warnings.length) await appendLog(jobId, `Warnings: ${validation.warnings.join(" | ")}`);
    if (!validation.ok) throw new Error(validation.errors.join("; "));

    await updateJob(jobId, { status: "packaging" });
    await appendLog(jobId, "Packaging ZIP");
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

    await updateJob(jobId, { status: "done", artifact_path: artifactPath, finished_at: new Date().toISOString() });
    await appendLog(jobId, "Done");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await updateJob(jobId, { status: "failed", error: message, finished_at: new Date().toISOString() });
    await appendLog(jobId, `Failed: ${message}`);
    throw err;
  }
}

export async function createBoilerplateJob(specInput: unknown, userId: string): Promise<string> {
  const spec = boilerplateSpecSchema.parse(specInput);
  const recipe = resolveRecipe(spec);
  const supabase = await createClient();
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