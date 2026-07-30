/**
 * Selection-driven highlight + remark creator. Renders nothing by
 * default; when the reader selects text inside a scope element it
 * captures the selection and shows a floating menu anchored to the
 * selection rectangle. The menu offers:
 *
 *   - A color palette (5 swatches) — click a swatch to save a highlight
 *     in that color. Choice is remembered for the session.
 *   - A "Note" button that opens an inline composer to attach a remark
 *     (anchored comment) to the same passage. Saves via the comments
 *     endpoint with anchor fields.
 *
 * Block resolution walks up from the selection's anchor to the nearest
 * ancestor with `data-id` — that's BlockNote's per-block wrapper. Offsets
 * are computed as character positions within the block's `textContent`.
 * v1 requires the selection to stay inside a single block; cross-block
 * selections quietly deselect (the storage model wants one block per
 * anchor).
 */
"use client";

import { MessageSquarePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Comment as CommentDto, Highlight, HighlightColor } from "@octofocus/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createCommentApi, createHighlightApi } from "../api/engagement-api";
import { AuthWall } from "./auth-wall";
import { HIGHLIGHT_BG, HIGHLIGHT_COLORS, HIGHLIGHT_LABEL, HIGHLIGHT_RING } from "./highlight-colors";

interface HighlightMenuProps {
  pageId: string;
  publicUrl: string;
  isAuthenticated: boolean;
  scopeRef: React.RefObject<HTMLElement | null>;
  onHighlightCreated: (h: Highlight) => void;
  onRemarkCreated: (c: CommentDto) => void;
}

interface CapturedSelection {
  rect: DOMRect;
  blockId: string;
  startOffset: number;
  endOffset: number;
  quote: string;
}

function nearestBlockId(node: Node | null): { id: string; el: HTMLElement } | null {
  let cur: Node | null = node;
  while (cur) {
    if (cur.nodeType === 1) {
      const id = (cur as HTMLElement).getAttribute("data-id");
      if (id) return { id, el: cur as HTMLElement };
    }
    cur = cur.parentNode;
  }
  return null;
}

function textOffsetIn(root: HTMLElement, node: Node, offsetWithinNode: number): number {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let total = 0;
  while (walker.nextNode()) {
    const cur = walker.currentNode as Text;
    if (cur === node) return total + offsetWithinNode;
    total += cur.data.length;
  }
  return total;
}

export function HighlightMenu({
  pageId,
  publicUrl,
  isAuthenticated,
  scopeRef,
  onHighlightCreated,
  onRemarkCreated,
}: HighlightMenuProps) {
  const [captured, setCaptured] = useState<CapturedSelection | null>(null);
  const [busy, setBusy] = useState(false);
  const [composeRemark, setComposeRemark] = useState(false);
  const [remarkBody, setRemarkBody] = useState("");
  const [chosenColor, setChosenColor] = useState<HighlightColor>("default");
  const suppressRef = useRef(false);

  useEffect(() => {
    const onUp = () => {
      if (suppressRef.current) {
        suppressRef.current = false;
        return;
      }
      const sel = window.getSelection();
      const scope = scopeRef.current;
      if (!sel || sel.isCollapsed || !scope) {
        if (!composeRemark) setCaptured(null);
        return;
      }
      const range = sel.getRangeAt(0);
      if (!scope.contains(range.startContainer) || !scope.contains(range.endContainer)) {
        return;
      }
      const startBlock = nearestBlockId(range.startContainer);
      const endBlock = nearestBlockId(range.endContainer);
      if (!startBlock || !endBlock || startBlock.id !== endBlock.id) {
        return;
      }
      const startOffset = textOffsetIn(startBlock.el, range.startContainer, range.startOffset);
      const endOffset = textOffsetIn(startBlock.el, range.endContainer, range.endOffset);
      const quote = sel.toString();
      if (endOffset <= startOffset || quote.trim().length === 0) {
        return;
      }
      setCaptured({
        rect: range.getBoundingClientRect(),
        blockId: startBlock.id,
        startOffset,
        endOffset,
        quote,
      });
      setComposeRemark(false);
      setRemarkBody("");
    };

    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-highlight-menu]")) return;
      setCaptured(null);
      setComposeRemark(false);
    };

    document.addEventListener("mouseup", onUp);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("mousedown", onDown);
    };
  }, [scopeRef, composeRemark]);

  if (!captured) return null;

  const menuWidth = composeRemark ? 320 : 240;
  const top = Math.max(8, captured.rect.top + window.scrollY - (composeRemark ? 160 : 48));
  const left = Math.min(
    window.innerWidth - menuWidth - 8,
    Math.max(8, captured.rect.left + captured.rect.width / 2 + window.scrollX - menuWidth / 2),
  );

  const saveHighlight = async (color: HighlightColor) => {
    setBusy(true);
    setChosenColor(color);
    try {
      const hl = await createHighlightApi(pageId, {
        blockId: captured.blockId,
        startOffset: captured.startOffset,
        endOffset: captured.endOffset,
        quote: captured.quote,
        color,
      });
      onHighlightCreated(hl);
      suppressRef.current = true;
      setCaptured(null);
      window.getSelection()?.removeAllRanges();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save highlight.");
    } finally {
      setBusy(false);
    }
  };

  const saveRemark = async () => {
    const body = remarkBody.trim();
    if (!body) return;
    setBusy(true);
    try {
      const cmt = await createCommentApi(pageId, {
        body,
        anchor: {
          blockId: captured.blockId,
          startOffset: captured.startOffset,
          endOffset: captured.endOffset,
          quote: captured.quote,
        },
      });
      onRemarkCreated(cmt);
      toast.success("Remark saved.");
      suppressRef.current = true;
      setCaptured(null);
      setComposeRemark(false);
      setRemarkBody("");
      window.getSelection()?.removeAllRanges();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save remark.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-highlight-menu
      className="border-border/60 bg-background pointer-events-auto absolute z-50 rounded-lg border shadow-lg"
      style={{ top, left, width: menuWidth }}
      onMouseDown={(e) => e.preventDefault()}
    >
      {isAuthenticated ? (
        composeRemark ? (
          <div className="flex flex-col gap-2 p-3">
            <div className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
              Add remark
            </div>
            <Textarea
              autoFocus
              value={remarkBody}
              onChange={(e) => setRemarkBody(e.target.value)}
              placeholder="What did this passage make you think of?"
              rows={4}
              className="text-xs"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setComposeRemark(false);
                  setRemarkBody("");
                }}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={saveRemark} disabled={busy || !remarkBody.trim()}>
                {busy ? "Saving…" : "Save remark"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1 p-1.5">
            <div className="flex items-center gap-1 pr-1">
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={busy}
                  onClick={() => void saveHighlight(c)}
                  aria-label={`Highlight in ${HIGHLIGHT_LABEL[c]}`}
                  title={HIGHLIGHT_LABEL[c]}
                  className="size-6 shrink-0 rounded-full border transition hover:scale-110"
                  style={{
                    background: HIGHLIGHT_BG[c],
                    borderColor: chosenColor === c ? HIGHLIGHT_RING[c] : "transparent",
                  }}
                />
              ))}
            </div>
            <div className="bg-border h-6 w-px" />
            <button
              type="button"
              onClick={() => setComposeRemark(true)}
              className="hover:bg-accent text-muted-foreground inline-flex items-center gap-1 rounded px-2 py-1 text-xs"
              disabled={busy}
            >
              <MessageSquarePlus className="size-3.5" />
              Note
            </button>
            <button
              type="button"
              onClick={() => setCaptured(null)}
              className="hover:bg-accent text-muted-foreground ml-auto grid size-6 place-items-center rounded"
              aria-label="Close"
              disabled={busy}
            >
              <X className="size-3.5" />
            </button>
          </div>
        )
      ) : (
        <AuthWall action="highlight or add a remark" returnTo={publicUrl}>
          <div className="text-muted-foreground cursor-pointer px-3 py-2 text-xs">
            Sign in to highlight or add a note
          </div>
        </AuthWall>
      )}
    </div>
  );
}
