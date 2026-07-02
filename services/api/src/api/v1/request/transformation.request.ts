import { z } from "zod";

const SourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: z.string().min(1).max(200_000) }),
  z.object({ kind: z.literal("url"), url: z.string().url() }),
  z.object({ kind: z.literal("note"), refId: z.string().min(1).max(64) }),
  z.object({ kind: z.literal("canvas"), refId: z.string().min(1).max(64) }),
  z.object({
    kind: z.literal("file"),
    fileText: z.string().min(1).max(200_000),
    fileMeta: z.record(z.unknown()).optional(),
  }),
]);

export const CreateTransformationSchema = z.object({
  workspaceId: z.string().min(1).max(64),
  projectId: z.string().min(1).max(64).optional().nullable(),
  templateId: z.string().min(1).max(64),
  title: z.string().min(1).max(200).optional(),
  source: SourceSchema,
});

export type CreateTransformationRequest = z.infer<typeof CreateTransformationSchema>;
