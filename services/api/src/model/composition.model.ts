import type { compositionMessages, compositions } from "../db/schemas/compositions";

export interface Composition {
  id: string;
  projectId: string;
  createdByUserId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export type CompositionMessageRole = "user" | "assistant";

/**
 * Assistant messages persist their structured block outputs so the
 * ComposerPane can rehydrate the card feed on reload. User messages
 * only carry `text`.
 */
export interface CompositionMessageContent {
  text?: string;
  blocks?: unknown[];
}

export interface CompositionMessage {
  id: string;
  compositionId: string;
  role: CompositionMessageRole;
  content: CompositionMessageContent;
  createdAt: Date;
}

export function toComposition(row: typeof compositions.$inferSelect): Composition {
  return {
    id: row.id,
    projectId: row.projectId,
    createdByUserId: row.createdByUserId,
    title: row.title,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export function toCompositionMessage(
  row: typeof compositionMessages.$inferSelect,
): CompositionMessage {
  return {
    id: row.id,
    compositionId: row.compositionId,
    role: row.role as CompositionMessageRole,
    content: (row.content as CompositionMessageContent) ?? {},
    createdAt: row.createdAt,
  };
}
