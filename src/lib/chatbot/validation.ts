import { z } from "zod";

const messageSchema = z.strictObject({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Message vide.").max(4000, "Message trop long."),
});

export const chatRequestSchema = z
  .strictObject({
    sessionId: z.string().uuid().max(64),
    messages: z.array(messageSchema).min(1).max(20),
  })
  .refine((value) => value.messages.at(-1)?.role === "user", {
    message: "Le dernier message doit être un message utilisateur.",
  });

export type ChatRequest = z.infer<typeof chatRequestSchema>;
