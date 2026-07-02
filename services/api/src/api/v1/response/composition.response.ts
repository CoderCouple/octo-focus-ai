import type { Composition, CompositionMessage } from "../../../model/composition.model";

export interface CompositionDto {
  id: string;
  projectId: string;
  createdByUserId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompositionMessageDto {
  id: string;
  compositionId: string;
  role: "user" | "assistant";
  content: { text?: string; blocks?: unknown[] };
  createdAt: string;
}

export interface WorkspaceCompositionSummaryDto {
  id: string;
  projectId: string;
  projectName: string;
  updatedAt: string;
  createdAt: string;
  messageCount: number;
}

export function compositionToDto(row: Composition): CompositionDto {
  return {
    id: row.id,
    projectId: row.projectId,
    createdByUserId: row.createdByUserId,
    title: row.title,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function compositionMessageToDto(row: CompositionMessage): CompositionMessageDto {
  return {
    id: row.id,
    compositionId: row.compositionId,
    role: row.role,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
  };
}
