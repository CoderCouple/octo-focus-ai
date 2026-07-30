/**
 * Applies anchored remarks (comments with an anchor block) to the
 * rendered article body by wrapping the matching text range in a
 * small `<span>` with a dotted underline + a click-to-open popover
 * showing the remark body.
 *
 * Same design as HighlightOverlay but uses `span` instead of `mark`
 * so highlights and remarks can nest without HTML weirdness. Marks
 * carry `data-remark-id` so re-apply can clean up its own additions.
 */
"use client";

import { useEffect } from "react";
import type { Comment } from "@octofocus/shared";

interface RemarkOverlayProps {
  remarks: Comment[];
  scopeRef: React.RefObject<HTMLElement | null>;
  onClick: (remark: Comment, anchor: HTMLElement) => void;
}

const REMARK_ATTR = "data-remark-id";
const REMARK_CLASS =
  "cursor-pointer border-b border-dashed border-foreground/60 hover:bg-foreground/5 transition-colors";

function unwrapExistingRemarks(scope: HTMLElement) {
  const spans = scope.querySelectorAll<HTMLElement>(`span[${REMARK_ATTR}]`);
  for (const s of Array.from(spans)) {
    const parent = s.parentNode;
    if (!parent) continue;
    while (s.firstChild) parent.insertBefore(s.firstChild, s);
    parent.removeChild(s);
    parent.normalize();
  }
}

function applyRemark(scope: HTMLElement, remark: Comment) {
  if (!remark.anchor) return;
  const block = scope.querySelector<HTMLElement>(`[data-id="${remark.anchor.blockId}"]`);
  if (!block) return;
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let idx = 0;
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    const nodeStart = idx;
    const nodeEnd = idx + node.data.length;
    idx = nodeEnd;
    if (nodeEnd <= remark.anchor.startOffset) continue;
    if (nodeStart >= remark.anchor.endOffset) break;

    const localStart = Math.max(0, remark.anchor.startOffset - nodeStart);
    const localEnd = Math.min(node.data.length, remark.anchor.endOffset - nodeStart);
    if (localEnd <= localStart) continue;

    const range = document.createRange();
    range.setStart(node, localStart);
    range.setEnd(node, localEnd);

    const span = document.createElement("span");
    span.setAttribute(REMARK_ATTR, remark.id);
    span.className = REMARK_CLASS;
    span.title = `Remark by ${remark.authorName}`;
    try {
      range.surroundContents(span);
    } catch {
      // Range crosses element boundary — skip; the next apply pass
      // catches the residual.
    }
    break;
  }
}

export function RemarkOverlay({ remarks, scopeRef, onClick }: RemarkOverlayProps) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    let raf = 0;
    const reapply = () => {
      unwrapExistingRemarks(scope);
      raf = requestAnimationFrame(() => {
        for (const r of remarks) applyRemark(scope, r);
        // Attach click handlers after render.
        const spans = scope.querySelectorAll<HTMLElement>(`span[${REMARK_ATTR}]`);
        spans.forEach((el) => {
          el.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const id = el.getAttribute(REMARK_ATTR);
            const remark = remarks.find((r) => r.id === id);
            if (remark) onClick(remark, el);
          });
        });
      });
    };

    reapply();
    // In addition to click, open on hover — with a small delay so
    // dragging over dotted spans doesn't spawn a popover per pixel.
    let hoverTimer: ReturnType<typeof setTimeout> | null = null;
    const onOver = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      const span = target?.closest<HTMLElement>(`span[${REMARK_ATTR}]`);
      if (!span) return;
      const id = span.getAttribute(REMARK_ATTR);
      const remark = remarks.find((r) => r.id === id);
      if (!remark) return;
      if (hoverTimer) clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => onClick(remark, span), 180);
    };
    const onOut = (ev: MouseEvent) => {
      const related = ev.relatedTarget as HTMLElement | null;
      if (related?.closest("[data-remark-popover]")) return;
      if (hoverTimer) clearTimeout(hoverTimer);
    };
    scope.addEventListener("mouseover", onOver);
    scope.addEventListener("mouseout", onOut);

    const mo = new MutationObserver(() => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(reapply);
    });
    mo.observe(scope, { childList: true, subtree: true, characterData: true });

    return () => {
      mo.disconnect();
      scope.removeEventListener("mouseover", onOver);
      scope.removeEventListener("mouseout", onOut);
      if (hoverTimer) clearTimeout(hoverTimer);
      if (raf) cancelAnimationFrame(raf);
      unwrapExistingRemarks(scope);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remarks]);

  return null;
}
