/**
 * Floating card shown next to a remark's anchored passage when the
 * reader clicks the dotted underline. Renders the remark body, the
 * quoted passage, and metadata (author + when). Click outside to
 * dismiss.
 */
"use client";

import { formatDistanceToNow } from "date-fns";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Comment } from "@octofocus/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface RemarkPopoverProps {
  remark: Comment;
  anchor: HTMLElement;
  onClose: () => void;
}

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

export function RemarkPopover({ remark, anchor, onClose }: RemarkPopoverProps) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    const rect = anchor.getBoundingClientRect();
    const width = 320;
    const top = rect.bottom + window.scrollY + 8;
    const left = Math.min(
      window.innerWidth - width - 8,
      Math.max(8, rect.left + window.scrollX + rect.width / 2 - width / 2),
    );
    setPos({ top, left });
  }, [anchor]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-remark-popover]")) return;
      if (target === anchor || anchor.contains(target)) return;
      onClose();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [anchor, onClose]);

  if (!pos) return null;

  return (
    <div
      data-remark-popover
      className="border-border/60 bg-background pointer-events-auto absolute z-50 w-80 rounded-lg border p-4 shadow-lg"
      style={{ top: pos.top, left: pos.left }}
    >
      <div className="flex items-start gap-3">
        <Avatar className="size-7 shrink-0">
          {remark.authorAvatarUrl ? (
            <AvatarImage src={remark.authorAvatarUrl} alt={remark.authorName} />
          ) : null}
          <AvatarFallback className="text-[10px] font-semibold">
            {initials(remark.authorName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-foreground text-sm font-medium">{remark.authorName}</span>
            <span className="text-muted-foreground text-[11px]">
              {formatDistanceToNow(new Date(remark.createdAt), { addSuffix: true })}
            </span>
          </div>
          {remark.anchor ? (
            <blockquote className="border-foreground/30 text-muted-foreground mt-2 border-l-2 pl-2 text-[11px] italic">
              &ldquo;{remark.anchor.quote}&rdquo;
            </blockquote>
          ) : null}
          <p className="text-foreground mt-2 whitespace-pre-wrap text-sm leading-relaxed">
            {remark.body}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="hover:bg-accent text-muted-foreground grid size-6 place-items-center rounded"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
