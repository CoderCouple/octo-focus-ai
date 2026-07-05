"use client";

import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/shadcn/style.css";
import { useRef } from "react";
import { ScrollDepthTracker } from "@/components/analytics/scroll-depth-tracker";
import { EVENTS } from "@/lib/analytics/events";
import { CodeBlock } from "@/features/notes/components/code-block";
import { FigureBlock } from "@/features/notes/components/figure-block";
import { FlashcardsBlock } from "@/features/notes/components/flashcards-block";
import { GenerativeUiBlock } from "@/features/notes/components/generative-ui-block";
import { InfographicBlock } from "@/features/notes/components/infographic-block";
import { MermaidBlock } from "@/features/notes/components/mermaid-block";
import { MindMapBlock } from "@/features/notes/components/mindmap-block";
import { QuizBlock } from "@/features/notes/components/quiz-block";
import { TableOfContentsRail } from "@/features/notes/components/table-of-contents-rail";

// Same custom block schema as the editor. Each block checks
// `editor.isEditable` internally and hides the source / edit toggle
// when it's false, so published notes only ever expose the rendered
// view to readers without edit access.
//
// This MUST stay in lockstep with `notes-editor-impl.tsx`. If a note
// contains a block type the schema doesn't register, BlockNote throws
// `Cannot read properties of undefined (reading 'isInGroup')` when
// creating the editor and the whole public page white-screens.
const schema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    mermaid: MermaidBlock(),
    richCode: CodeBlock(),
    generativeUi: GenerativeUiBlock(),
    figure: FigureBlock(),
    quiz: QuizBlock(),
    flashcards: FlashcardsBlock(),
    infographic: InfographicBlock(),
    mindmap: MindMapBlock(),
  },
});

export interface NotesReadOnlyImplProps {
  initialContent: unknown;
}

export function NotesReadOnlyImpl({ initialContent }: NotesReadOnlyImplProps) {
  const initialBlocks =
    initialContent &&
    typeof initialContent === "object" &&
    Array.isArray((initialContent as { blocks?: unknown }).blocks)
      ? ((initialContent as { blocks: unknown[] }).blocks as never)
      : undefined;

  const editor = useCreateBlockNote({ schema, initialContent: initialBlocks });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  return (
    <div ref={scrollRef} className="bg-background relative h-full overflow-auto">
      <ScrollDepthTracker containerRef={scrollRef} event={EVENTS.PUBLIC_NOTE_SCROLL} />
      <TableOfContentsRail editor={editor as never} />
      <BlockNoteView editor={editor} editable={false} slashMenu={false} sideMenu={false} />
    </div>
  );
}
