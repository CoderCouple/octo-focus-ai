"use client";

import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/shadcn/style.css";
import { useRef } from "react";
import { ScrollDepthTracker } from "@/components/analytics/scroll-depth-tracker";
import { EVENTS } from "@/lib/analytics/events";
import { octoBlockNoteSchema } from "@/features/notes/lib/blocknote-schema";
import { TableOfContentsRail } from "@/features/notes/components/table-of-contents-rail";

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

  const editor = useCreateBlockNote({
    schema: octoBlockNoteSchema,
    initialContent: initialBlocks,
  });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  return (
    <div ref={scrollRef} className="bg-background relative h-full overflow-auto">
      <ScrollDepthTracker containerRef={scrollRef} event={EVENTS.PUBLIC_NOTE_SCROLL} />
      <TableOfContentsRail editor={editor as never} />
      <BlockNoteView editor={editor} editable={false} slashMenu={false} sideMenu={false} />
    </div>
  );
}
