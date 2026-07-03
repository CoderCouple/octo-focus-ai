"use server";

import { runAction } from "@/lib/api/action";
import { getNoteApi, updateNoteApi } from "@/features/notes/api/notes-api";
import type {
  FlashcardsOutput,
  InfographicOutput,
  MarkdownOutput,
  MindmapOutput,
  QuizOutput,
  Transformation,
} from "../types";

interface DocumentShape {
  blocks: unknown[];
}

/**
 * Append the appropriate BlockNote block for a transformation to a
 * target note's document. Called from the Transformer detail page's
 * "Add to note" picker.
 *
 * - quiz/flashcards/infographic → dedicated custom blocks pointing
 *   at transformationId (+ JSON snapshot for offline / public view).
 * - mindmap → existing MermaidBlock with the mermaid source inline.
 * - markdown → one paragraph block with the full markdown text.
 *   Users can restructure manually; parsing markdown → BlockNote
 *   blocks server-side is deferred.
 */
export async function insertTransformationIntoNoteAction(
  pageId: string,
  transformation: Transformation,
) {
  return runAction(async () => {
    const page = await getNoteApi(pageId);
    const document = page.document as DocumentShape | null | undefined;
    const currentBlocks = Array.isArray(document?.blocks) ? document.blocks : [];
    const newBlock = buildBlock(transformation);
    if (!newBlock) throw new Error("Unsupported output kind.");
    const nextDocument = { ...(document ?? {}), blocks: [...currentBlocks, newBlock] };
    const updated = await updateNoteApi(pageId, { document: nextDocument });
    return updated;
  });
}

function buildBlock(t: Transformation): unknown {
  const snapshot = JSON.stringify(t.output ?? {});
  switch (t.outputKind) {
    case "quiz":
      return {
        type: "quiz",
        props: { transformationId: t.id, snapshot, title: t.title },
      };
    case "flashcards":
      return {
        type: "flashcards",
        props: { transformationId: t.id, snapshot, title: t.title },
      };
    case "infographic":
      return {
        type: "infographic",
        props: { transformationId: t.id, snapshot, title: t.title },
      };
    case "mindmap": {
      const out = t.output as MindmapOutput;
      return {
        type: "mindmap",
        props: { code: out.mermaid ?? "", title: out.title ?? t.title },
      };
    }
    case "markdown": {
      const out = t.output as MarkdownOutput;
      return {
        type: "paragraph",
        content: [{ type: "text", text: out.markdown ?? "", styles: {} }],
      };
    }
    default:
      return null;
  }
}

// Only imported so tsc keeps track of the union types even if the
// inference above bails out — safe to remove if desired.
type _Unused = QuizOutput | FlashcardsOutput | InfographicOutput;
export type { _Unused as __TransformerInsertTypes };
