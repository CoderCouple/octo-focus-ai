import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { CodeBlock } from "../components/code-block";
import { FigureBlock } from "../components/figure-block";
import { FlashcardsBlock } from "../components/flashcards-block";
import { GenerativeUiBlock } from "../components/generative-ui-block";
import { InfographicBlock } from "../components/infographic-block";
import { MermaidBlock } from "../components/mermaid-block";
import { MindMapBlock } from "../components/mindmap-block";
import { QuizBlock } from "../components/quiz-block";

/**
 * Canonical OctoFocusAI BlockNote schema — single source of truth for
 * every surface that has to parse or render a note document.
 *
 * Adding a new custom block? Add it here, and both the workspace editor
 * (`notes-editor-impl.tsx`) and the public readonly renderer
 * (`notes-readonly-impl.tsx`) pick it up. Don't inline `blockSpecs` in
 * a consumer — that's how we shipped the crash where the public
 * renderer registered 4 of 9 custom blocks and any note with a
 * `mindmap` white-screened its share page.
 *
 * Each block component checks `editor.isEditable` internally and hides
 * source / edit affordances when it's false, so this same schema
 * powers both read-write and read-only surfaces.
 */
export const octoBlockNoteSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    mermaid: MermaidBlock(),
    // ONE code block everywhere — `richCode`. Legacy `codeBlock` rows
    // are rewritten to `richCode` before the editor sees them, so we
    // don't register a back-compat spec.
    richCode: CodeBlock(),
    generativeUi: GenerativeUiBlock(),
    figure: FigureBlock(),
    // Transformer-produced artifacts. Each stores `transformationId`
    // (source of truth) + a JSON snapshot for offline rendering.
    quiz: QuizBlock(),
    flashcards: FlashcardsBlock(),
    infographic: InfographicBlock(),
    mindmap: MindMapBlock(),
  },
});

export type OctoBlockNoteSchema = typeof octoBlockNoteSchema;
