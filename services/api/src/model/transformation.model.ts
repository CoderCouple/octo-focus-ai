import type {
  transformations,
  transformationTemplates,
} from "../db/schemas/transformations";
import type { Visibility } from "./project.model";

export type OutputKind = "quiz" | "flashcards" | "infographic" | "mindmap" | "markdown";
export type SourceKind = "text" | "url" | "note" | "canvas" | "file";
export type TransformationStatus = "pending" | "running" | "succeeded" | "failed";

export interface TransformationTemplate {
  id: string;
  workspaceId: string | null;
  name: string;
  description: string;
  systemPrompt: string;
  outputKind: OutputKind;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Structured output shapes — mirror the tool-use tool inputs. */
export type QuizQuestion =
  | {
      type: "SINGLE_SELECT";
      question: string;
      options: string[];
      correctIndex: number;
      explanation?: string;
    }
  | {
      type: "MULTI_SELECT";
      question: string;
      options: string[];
      correctIndices: number[];
      explanation?: string;
    }
  | {
      type: "TRUE_FALSE";
      question: string;
      correct: boolean;
      explanation?: string;
    }
  | {
      type: "MATCH_THE_FOLLOWING";
      question: string;
      leftItems: Array<{ id: string; label: string }>;
      rightItems: Array<{ id: string; label: string }>;
      correctMap: Record<string, string>;
      explanation?: string;
    };

export interface QuizOutput {
  questions: QuizQuestion[];
}

export interface FlashcardsOutput {
  cards: Array<{ front: string; back: string }>;
}

export interface InfographicOutput {
  title: string;
  /** AntV Infographic DSL. New rows always carry this. */
  dsl?: string;
  /** Legacy inline SVG from the previous output format. */
  svg?: string;
  caption?: string;
}

export interface MindmapOutput {
  title: string;
  mermaid: string;
}

export interface MarkdownOutput {
  markdown: string;
}

export type TransformationOutput =
  | QuizOutput
  | FlashcardsOutput
  | InfographicOutput
  | MindmapOutput
  | MarkdownOutput
  | Record<string, never>;

export interface Transformation {
  id: string;
  workspaceId: string;
  projectId: string | null;
  templateId: string;
  createdByUserId: string;
  title: string;
  outputKind: OutputKind;
  sourceKind: SourceKind;
  sourceUrl: string | null;
  sourceText: string;
  sourceRefId: string | null;
  sourceMeta: Record<string, unknown>;
  output: TransformationOutput;
  status: TransformationStatus;
  errorMessage: string | null;
  publicSlug: string | null;
  visibility: Visibility;
  publishedAt: Date | null;
  lastPublishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export function toTransformationTemplate(
  row: typeof transformationTemplates.$inferSelect,
): TransformationTemplate {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    description: row.description,
    systemPrompt: row.systemPrompt,
    outputKind: row.outputKind as OutputKind,
    isSystem: row.isSystem,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toTransformation(
  row: typeof transformations.$inferSelect,
): Transformation {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    projectId: row.projectId,
    templateId: row.templateId,
    createdByUserId: row.createdByUserId,
    title: row.title,
    outputKind: row.outputKind as OutputKind,
    sourceKind: row.sourceKind as SourceKind,
    sourceUrl: row.sourceUrl,
    sourceText: row.sourceText,
    sourceRefId: row.sourceRefId,
    sourceMeta: (row.sourceMeta as Record<string, unknown>) ?? {},
    output: (row.output as TransformationOutput) ?? {},
    status: row.status as TransformationStatus,
    errorMessage: row.errorMessage,
    publicSlug: row.publicSlug,
    visibility: row.visibility,
    publishedAt: row.publishedAt,
    lastPublishedAt: row.lastPublishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}
