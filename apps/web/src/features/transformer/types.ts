export type OutputKind =
  | "quiz"
  | "flashcards"
  | "infographic"
  | "mindmap"
  | "markdown";

export type SourceKind = "text" | "url" | "note" | "canvas" | "file";

export type TransformationStatus = "pending" | "running" | "succeeded" | "failed";

export interface TransformationTemplate {
  id: string;
  workspaceId: string | null;
  name: string;
  description: string;
  outputKind: OutputKind;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

// Structured output shapes — match the API tool-use tool inputs.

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
  /**
   * AntV Infographic DSL (`infographic <template>\n data\n  ...`).
   * New rows carry `dsl`. Legacy rows only have `svg` — kept optional
   * so the renderer can fall back to inline SVG.
   */
  dsl?: string;
  /** Legacy: inline SVG from the old raw-SVG output. */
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
  visibility: "private" | "unlisted" | "workspace" | "public";
  createdAt: string;
  updatedAt: string;
}

/** Request body shapes for creating a transformation. */
export type SourceInput =
  | { kind: "text"; text: string }
  | { kind: "url"; url: string }
  | { kind: "note"; refId: string }
  | { kind: "canvas"; refId: string }
  | { kind: "file"; fileText: string; fileMeta?: Record<string, unknown> };

export interface CreateTransformationRequest {
  workspaceId: string;
  projectId?: string | null;
  templateId: string;
  title?: string;
  source: SourceInput;
}

export interface FileUploadResponse {
  fileText: string;
  fileMeta: Record<string, unknown>;
}
