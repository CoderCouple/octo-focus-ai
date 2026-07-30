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
  /**
   * When true, drop the internal scroll wrapper + collapsed TOC rail and
   * render inline in the parent's document flow. Used by the published
   * layout, which owns its own scroll (window-level) so features like
   * the scroll-progress hairline and the right-rail scroll-spy work.
   */
  embedded?: boolean;
}

export function NotesReadOnlyImpl({ initialContent, embedded = false }: NotesReadOnlyImplProps) {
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

  if (embedded) {
    // No inner scroll container — the parent (PublishedNoteLayout) owns
    // window-level scroll, so the scroll-progress hairline and the
    // scroll-spy TOC can observe the same viewport as the reader.
    // The rail uses `positioning="fixed"` so it pins to the viewport
    // edge (where the browser scrollbar would sit) instead of the
    // article container.
    return (
      <>
        <BlockNoteView editor={editor} editable={false} slashMenu={false} sideMenu={false} />
        <TableOfContentsRail
          editor={editor as never}
          positioning="fixed"
          minHeadings={1}
        />
      </>
    );
  }

  return (
    <div ref={scrollRef} className="bg-background relative h-full overflow-auto">
      <ScrollDepthTracker containerRef={scrollRef} event={EVENTS.PUBLIC_NOTE_SCROLL} />
      <TableOfContentsRail editor={editor as never} />
      <BlockNoteView editor={editor} editable={false} slashMenu={false} sideMenu={false} />
    </div>
  );
}
