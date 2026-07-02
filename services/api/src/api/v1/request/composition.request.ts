import { z } from "zod";

export const ComposerStreamRequestSchema = z.object({
  userMessage: z.string().min(1).max(8000),
});

export type ComposerStreamRequest = z.infer<typeof ComposerStreamRequestSchema>;
