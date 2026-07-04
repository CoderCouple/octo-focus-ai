export interface Composition {
  id: string;
  projectId: string;
  createdByUserId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceCompositionSummary {
  id: string;
  projectId: string;
  projectName: string;
  updatedAt: string;
  createdAt: string;
  messageCount: number;
}

export type ComposerBlockText = {
  type: "text";
  text: string;
  styles: Record<string, never>;
};

export type ComposerBlock =
  | { type: "heading"; props: { level: 1 | 2 | 3 }; content: ComposerBlockText[] }
  | { type: "paragraph"; content: ComposerBlockText[] }
  | { type: "bulletListItem"; content: ComposerBlockText[] }
  | { type: "numberedListItem"; content: ComposerBlockText[] }
  | { type: "richCode"; props: { language: string; code: string } };

export interface CompositionMessage {
  id: string;
  compositionId: string;
  role: "user" | "assistant";
  content: { text?: string; blocks?: ComposerBlock[] };
  createdAt: string;
}
