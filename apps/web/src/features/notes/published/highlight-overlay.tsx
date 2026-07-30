/**
 * Applies existing public highlights to the rendered article body by
 * wrapping matching text ranges in `<mark>` elements. Effect re-runs
 * whenever the highlight list changes; a MutationObserver on the scope
 * re-applies after BlockNote finishes hydrating (initial mount races).
 *
 * Cleanup unwraps every applied mark before re-applying so switching
 * blocks or removing a highlight doesn't leak marks. Marks carry a
 * `data-highlight-id` so we can identify + unwrap our own additions
 * without touching any `<mark>` an author put inside the note itself.
 */
"use client";

import { useEffect } from "react";
import type { Highlight } from "@octofocus/shared";
import { HIGHLIGHT_BG } from "./highlight-colors";

interface HighlightOverlayProps {
  highlights: Highlight[];
  scopeRef: React.RefObject<HTMLElement | null>;
}

const MARK_ATTR = "data-highlight-id";
const MARK_CLASS = "rounded-sm px-0.5 py-0 decoration-transparent";

function unwrapExistingMarks(scope: HTMLElement) {
  const marks = scope.querySelectorAll<HTMLElement>(`mark[${MARK_ATTR}]`);
  for (const m of Array.from(marks)) {
    const parent = m.parentNode;
    if (!parent) continue;
    while (m.firstChild) parent.insertBefore(m.firstChild, m);
    parent.removeChild(m);
    parent.normalize();
  }
}

function applyHighlight(scope: HTMLElement, hl: Highlight) {
  const block = scope.querySelector<HTMLElement>(`[data-id="${hl.blockId}"]`);
  if (!block) return;
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let idx = 0;
  const target = { start: hl.startOffset, end: hl.endOffset };
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    const nodeStart = idx;
    const nodeEnd = idx + node.data.length;
    idx = nodeEnd;
    if (nodeEnd <= target.start) continue;
    if (nodeStart >= target.end) break;

    const localStart = Math.max(0, target.start - nodeStart);
    const localEnd = Math.min(node.data.length, target.end - nodeStart);
    if (localEnd <= localStart) continue;

    const range = document.createRange();
    range.setStart(node, localStart);
    range.setEnd(node, localEnd);

    const mark = document.createElement("mark");
    mark.setAttribute(MARK_ATTR, hl.id);
    mark.className = MARK_CLASS;
    mark.style.background = HIGHLIGHT_BG[hl.color] ?? HIGHLIGHT_BG.default;
    mark.title = `Highlight — ${new Date(hl.createdAt).toLocaleDateString()}`;
    try {
      range.surroundContents(mark);
    } catch {
      // surroundContents throws when the range crosses element boundaries;
      // for the residual case just skip and let the next node handle its
      // slice. Users see a partial highlight instead of a crash.
    }
    // After a surround, the walker's node references may drift — bail
    // out and rely on the outer effect re-running for the next apply.
    break;
  }
}

export function HighlightOverlay({ highlights, scopeRef }: HighlightOverlayProps) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    let raf = 0;
    const reapply = () => {
      unwrapExistingMarks(scope);
      // BlockNote may still be mounting on first paint; a rAF lets us
      // apply after its DOM is stable.
      raf = requestAnimationFrame(() => {
        for (const hl of highlights) applyHighlight(scope, hl);
      });
    };

    reapply();
    // Re-apply when the article's DOM mutates (BlockNote hydration,
    // typography-driven re-renders). Debounced via cancelling the
    // pending frame — one apply per animation tick max.
    const mo = new MutationObserver(() => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        // Skip mutations that were caused by our own mark inserts.
        unwrapExistingMarks(scope);
        for (const hl of highlights) applyHighlight(scope, hl);
      });
    });
    mo.observe(scope, { childList: true, subtree: true, characterData: true });

    return () => {
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
      unwrapExistingMarks(scope);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlights]);

  return null;
}
