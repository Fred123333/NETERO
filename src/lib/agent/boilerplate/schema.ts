import { z } from "zod";

export const boilerplateSpecSchema = z.object({
  title: z.string().min(3).max(80),
  slug: z.string().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.enum(["SaaS", "E-commerce", "IA & Copilotes", "Micro-services"]),
  description: z.string().min(20).max(500),
  targetAudience: z.string().min(3).max(120),
  features: z.array(z.string().min(2).max(80)).min(2).max(12),
  stack: z.array(z.string().min(2).max(40)).min(3).max(12),
});

export type BoilerplateSpec = z.infer<typeof boilerplateSpecSchema>;

export const blueprintFileSchema = z.object({
  path: z.string().min(2).max(180),
  purpose: z.string().min(5).max(240),
  kind: z.enum(["config", "app", "component", "lib", "style", "doc", "test"]),
});

export const blueprintSchema = z.object({
  title: z.string(),
  slug: z.string(),
  summary: z.string().min(20).max(500),
  recipe: z.literal("saas-starter"),
  dependencies: z.array(z.string()).min(3).max(30),
  devDependencies: z.array(z.string()).max(30),
  envVars: z.array(z.object({ name: z.string(), description: z.string(), required: z.boolean() })).max(20),
  files: z.array(blueprintFileSchema).min(8).max(40),
  acceptanceCriteria: z.array(z.string()).min(3).max(12),
});

export type BoilerplateBlueprint = z.infer<typeof blueprintSchema>;

export interface BoilerplateFile {
  path: string;
  content: string;
}