import { z } from "zod";

const optionalText = (max: number) =>
  z.preprocess((value) => (value === "" ? null : value), z.string().trim().max(max).nullable());

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Le nom complet est trop court.").max(80),
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{3,30}$|^$/, "3 à 30 caractères : lettres, chiffres, - ou _."),
  bio: optionalText(500),
  phone: optionalText(30),
  location: optionalText(100),
  website: z.preprocess(
    (value) => (value === "" ? null : value),
    z.union([z.url("URL invalide."), z.null()])
  ),
  organization: optionalText(100),
});

export const emailSchema = z.email("Adresse email invalide.");

export const passwordSchema = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  .max(72, "Le mot de passe ne peut pas dépasser 72 caractères.");

export const projectSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(80),
  description: optionalText(500),
  category: z.string().trim().min(2).max(50),
  version: z.string().trim().max(20),
  stack: z.string().trim().max(200),
  status: z.enum(["brouillon", "staging", "production"]),
});

export const preferencesSchema = z.object({
  theme: z.enum(["dark", "light"]),
  language: z.enum(["fr", "en"]),
  density: z.enum(["comfort", "compact"]),
  notifications: z.object({
    generation: z.boolean(),
    boilerplates: z.boolean(),
    security: z.boolean(),
    weekly: z.boolean(),
  }),
});

export const permissionsSchema = z.object({
  userId: z.string().uuid(),
  view: z.boolean(),
  edit: z.boolean(),
  add: z.boolean(),
});
