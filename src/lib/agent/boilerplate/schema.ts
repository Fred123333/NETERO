import { z } from "zod";

export const boilerplateSpecSchema = z.object({
  title: z
    .string()
    .min(3, "Le titre doit contenir au moins 3 caractères.")
    .max(120, "Le titre ne peut pas dépasser 120 caractères."),
  slug: z
    .string()
    .min(3, "Le slug doit contenir au moins 3 caractères.")
    .max(80, "Le slug ne peut pas dépasser 80 caractères.")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Le slug doit être en minuscules avec des tirets (ex. saas-ai-starter)."),
  category: z.enum(["SaaS", "E-commerce", "IA & Copilotes", "Micro-services"], {
    message: "Catégorie invalide.",
  }),
  description: z
    .string()
    .min(20, "La description doit contenir au moins 20 caractères.")
    .max(1000, "La description ne peut pas dépasser 1000 caractères."),
  targetAudience: z
    .string()
    .min(3, "L'audience cible doit contenir au moins 3 caractères.")
    .max(300, "L'audience cible ne peut pas dépasser 300 caractères."),
  features: z
    .array(
      z
        .string()
        .min(2, "Une fonctionnalité doit contenir au moins 2 caractères.")
        .max(120, "Une fonctionnalité ne peut pas dépasser 120 caractères.")
    )
    .min(2, "Ajoutez au moins 2 fonctionnalités.")
    .max(20, "Vous ne pouvez pas ajouter plus de 20 fonctionnalités."),
  stack: z
    .array(
      z
        .string()
        .min(2, "Une techno doit contenir au moins 2 caractères.")
        .max(60, "Une techno ne peut pas dépasser 60 caractères.")
    )
    .min(3, "Ajoutez au moins 3 technologies.")
    .max(12, "Vous ne pouvez pas ajouter plus de 12 technologies."),
});

export type BoilerplateSpec = z.infer<typeof boilerplateSpecSchema>;

export const recipeIdSchema = z.enum([
  "saas-starter",
  "ecommerce-headless",
  "ai-copilot",
  "api-microservices",
]);

export type RecipeId = z.infer<typeof recipeIdSchema>;

export const blueprintFileSchema = z.object({
  path: z.string().min(2).max(180),
  purpose: z.string().min(5).max(240),
  kind: z.enum(["config", "app", "component", "lib", "style", "doc", "test"]),
});

export const blueprintSchema = z.object({
  title: z.string(),
  slug: z.string(),
  summary: z.string().min(20).max(500),
  recipe: recipeIdSchema,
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

export const regenerateFileInputSchema = z.object({
  jobId: z.string().uuid(),
  path: z.string().min(2).max(180),
});

export type RegenerateFileInput = z.infer<typeof regenerateFileInputSchema>;
