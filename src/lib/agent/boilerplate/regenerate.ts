import { generateText } from "ai";
import { createClient } from "@/lib/supabase/server";
import { buildBoilerplateZip } from "./package";
import { fileSystemPrompt, fileUserPrompt } from "./prompt";
import { resolveRecipe } from "./recipes";
import { blueprintSchema, boilerplateSpecSchema, type BoilerplateFile } from "./schema";
import { getModel } from "./run";
import { validateGeneratedFiles } from "./validate";
import { estimateCost, type TokenUsage } from "./credits";

type DbClient = Awaited<ReturnType<typeof createClient>>;

export interface RegenerateResult {
  content: string;
  fileCount: number;
  usage: TokenUsage;
}

export async function regenerateBoilerplateFile(
  jobId: string,
  path: string,
  options: { supabase?: DbClient } = {}
): Promise<RegenerateResult> {
  const supabase = options.supabase ?? (await createClient());
  const { data: jobData, error: jobError } = await supabase
    .from("boilerplate_jobs")
    .select("*")
    .eq("id", jobId)
    .single();
  if (jobError || !jobData) throw new Error(jobError?.message || "Job introuvable.");

  const job = jobData as {
    spec: unknown;
    blueprint: unknown;
    model: string;
    tokens_input?: number;
    tokens_output?: number;
    cost_estimate?: number;
  };
  if (!job.blueprint) throw new Error("Ce job n'a pas encore de blueprint.");

  const spec = boilerplateSpecSchema.parse(job.spec);
  const blueprint = blueprintSchema.parse(job.blueprint);
  const recipe = resolveRecipe(spec);

  const { data: fileRows, error: filesError } = await supabase
    .from("boilerplate_job_files")
    .select("path, content")
    .eq("job_id", jobId);
  if (filesError) throw new Error(`Lecture des fichiers impossible : ${filesError.message}`);

  const files: BoilerplateFile[] = (fileRows ?? []).map((row) => ({
    path: String((row as { path: unknown }).path),
    content: String((row as { content: unknown }).content),
  }));
  if (!files.some((file) => file.path === path)) {
    throw new Error(`Fichier introuvable : ${path}`);
  }

  const planned = blueprint.files.find((file) => file.path === path);
  const purpose = planned?.purpose ?? `Regenerate ${path}`;
  const others = files.filter((file) => file.path !== path);

  const model = getModel();
  const result = await generateText({
    model,
    system: fileSystemPrompt(recipe),
    prompt: fileUserPrompt(spec, blueprint, path, purpose, others),
    temperature: 0.2,
  });

  const content = result.text.replace(/^```[a-zA-Z]*\n?/, "").replace(/\n?```$/, "").trimEnd() + "\n";
  const updated = [...others, { path, content }];

  const validation = validateGeneratedFiles(blueprint, updated, recipe);
  if (!validation.ok) {
    throw new Error(`Régénération invalide : ${validation.errors.join("; ")}`);
  }

  const { error: upsertError } = await supabase
    .from("boilerplate_job_files")
    .upsert(
      { job_id: jobId, path, content, bytes: Buffer.byteLength(content, "utf8") },
      { onConflict: "job_id,path" }
    );
  if (upsertError) throw new Error(`Enregistrement du fichier impossible : ${upsertError.message}`);

  const zip = buildBoilerplateZip(updated);
  const artifactPath = `jobs/${jobId}/${spec.slug}.zip`;
  const upload = await supabase.storage.from("boilerplates").upload(artifactPath, zip, {
    contentType: "application/zip",
    upsert: true,
  });
  if (upload.error) throw new Error(`Mise à jour du ZIP impossible : ${upload.error.message}`);

  const usage: TokenUsage = {
    inputTokens: result.usage?.inputTokens ?? 0,
    outputTokens: result.usage?.outputTokens ?? 0,
  };
  const actual = await estimateCost(supabase, job.model, usage);
  const tokensInput = Number(job.tokens_input ?? 0) + usage.inputTokens;
  const tokensOutput = Number(job.tokens_output ?? 0) + usage.outputTokens;
  const costEstimate = Number(job.cost_estimate ?? 0) + actual.costUsd;

  await supabase
    .from("boilerplate_jobs")
    .update({
      file_count: updated.length,
      artifact_path: artifactPath,
      tokens_input: tokensInput,
      tokens_output: tokensOutput,
      cost_estimate: Number(costEstimate.toFixed(4)),
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);

  return { content, fileCount: updated.length, usage };
}
