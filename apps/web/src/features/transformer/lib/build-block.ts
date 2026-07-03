import type { MarkdownOutput, MindmapOutput, Transformation } from "../types";

/**
 * Convert a Transformation into the BlockNote block JSON that should
 * be inserted into a note.
 *
 * Mirrors the server-side `insertTransformationIntoNoteAction` logic
 * — kept in sync so client-side slash-menu inserts and server-side
 * detail-page picker inserts produce identical blocks.
 */
export function buildTransformationBlock(t: Transformation): unknown {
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
  }
}
