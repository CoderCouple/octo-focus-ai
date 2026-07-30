/**
 * Sticky left rail with the three reader affordances: thumb up + count,
 * thumb down + count, highlight glyph + count (click → panel), share.
 *
 * Live counts read from an in-memory engagement summary seeded from the
 * server; writes go through the client API + update state optimistically.
 * Anon visitors see the buttons but tapping any writes triggers an
 * inline AuthWall pointing at /login with the return path.
 */
"use client";

import {
  Check,
  Copy,
  Highlighter,
  MessageSquareText,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { Comment as CommentDto, Highlight, PageEngagementSummary } from "@octofocus/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { unvotePageApi, votePageApi } from "../api/engagement-api";
import { AuthWall } from "./auth-wall";
import { HIGHLIGHT_BG } from "./highlight-colors";

interface LeftEngagementRailProps {
  pageId: string;
  publicUrl: string;
  isAuthenticated: boolean;
  initial: PageEngagementSummary;
  applauseEnabled: boolean;
  highlightsEnabled: boolean;
  commentsEnabled: boolean;
  /** Full highlight list — powers the highlights drawer button. */
  highlights: Highlight[];
  /** Anchored remarks — powers the remarks drawer button. */
  remarks: CommentDto[];
}

export function LeftEngagementRail({
  pageId,
  publicUrl,
  isAuthenticated,
  initial,
  applauseEnabled,
  highlightsEnabled,
  commentsEnabled,
  highlights,
  remarks,
}: LeftEngagementRailProps) {
  const [state, setState] = useState<PageEngagementSummary>(initial);
  const [busy, setBusy] = useState(false);

  const applyVote = async (next: 1 | -1) => {
    if (busy) return;
    setBusy(true);
    const isTogglingOff = state.currentUserVote === next;
    // Optimistic update; snap back on failure.
    setState((prev) => {
      const nextVote = isTogglingOff ? null : next;
      const wasUp = prev.currentUserVote === 1;
      const wasDown = prev.currentUserVote === -1;
      const isUp = nextVote === 1;
      const isDown = nextVote === -1;
      const upDelta = (isUp ? 1 : 0) - (wasUp ? 1 : 0);
      const downDelta = (isDown ? 1 : 0) - (wasDown ? 1 : 0);
      return {
        ...prev,
        currentUserVote: nextVote,
        upvoteCount: Math.max(0, prev.upvoteCount + upDelta),
        downvoteCount: Math.max(0, prev.downvoteCount + downDelta),
        applauseCount: prev.applauseCount + (isTogglingOff ? -next : next - (prev.currentUserVote ?? 0)),
      };
    });
    try {
      const fresh = isTogglingOff
        ? await unvotePageApi(pageId)
        : await votePageApi(pageId, next);
      setState(fresh);
    } catch (err) {
      setState(initial);
      toast.error(err instanceof Error ? err.message : "Could not save vote.");
    } finally {
      setBusy(false);
    }
  };

  const upActive = state.currentUserVote === 1;
  const downActive = state.currentUserVote === -1;

  const upBtn = (
    <button
      type="button"
      onClick={() => (isAuthenticated ? applyVote(1) : undefined)}
      disabled={busy || !applauseEnabled}
      aria-pressed={upActive}
      aria-label="Upvote"
      className={cn(
        "flex size-8 items-center justify-center rounded border transition",
        upActive
          ? "border-foreground bg-foreground text-background"
          : "border-border hover:bg-accent text-muted-foreground",
        !applauseEnabled && "cursor-not-allowed opacity-40",
      )}
    >
      <ThumbsUp className="size-3.5" />
    </button>
  );

  const downBtn = (
    <button
      type="button"
      onClick={() => (isAuthenticated ? applyVote(-1) : undefined)}
      disabled={busy || !applauseEnabled}
      aria-pressed={downActive}
      aria-label="Downvote"
      className={cn(
        "flex size-8 items-center justify-center rounded border transition",
        downActive
          ? "border-foreground bg-foreground text-background"
          : "border-border hover:bg-accent text-muted-foreground",
        !applauseEnabled && "cursor-not-allowed opacity-40",
      )}
    >
      <ThumbsDown className="size-3.5" />
    </button>
  );

  return (
    <aside className="sticky top-24 hidden flex-col items-center gap-6 self-start lg:flex">
      {applauseEnabled ? (
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-col items-center gap-1">
            {isAuthenticated ? (
              upBtn
            ) : (
              <AuthWall action="upvote this post" returnTo={publicUrl}>
                {upBtn}
              </AuthWall>
            )}
            <span className="text-foreground text-xs font-medium tabular-nums">
              {state.upvoteCount}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            {isAuthenticated ? (
              downBtn
            ) : (
              <AuthWall action="react to this post" returnTo={publicUrl}>
                {downBtn}
              </AuthWall>
            )}
            <span className="text-foreground text-xs font-medium tabular-nums">
              {state.downvoteCount}
            </span>
          </div>
        </div>
      ) : null}

      {highlightsEnabled ? (
        <HighlightsPopover count={state.highlightCount} highlights={highlights} pageId={pageId} />
      ) : null}

      {commentsEnabled ? <RemarksPopover remarks={remarks} /> : null}

      <SharePopover publicUrl={publicUrl} />

      {!isAuthenticated ? (
        <div className="mt-2 text-center">
          <Link
            href={`/login?next=${encodeURIComponent(publicUrl)}`}
            className="text-muted-foreground hover:text-foreground text-[10px] underline underline-offset-4"
          >
            Sign in
          </Link>
        </div>
      ) : null}
    </aside>
  );
}

function HighlightsPopover({
  count,
  highlights,
  pageId,
}: {
  count: number;
  highlights: Highlight[];
  pageId: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="hover:bg-accent border-border text-muted-foreground flex size-8 flex-col items-center justify-center rounded border transition"
          aria-label={`${count} highlight${count === 1 ? "" : "s"} on this page`}
          title={
            count === 0
              ? "No highlights yet — select any text to add one"
              : `${count} highlight${count === 1 ? "" : "s"}`
          }
        >
          <Highlighter className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="start" className="w-96 p-0" sideOffset={12}>
        <HighlightsList highlights={highlights} pageId={pageId} count={count} />
      </PopoverContent>
    </Popover>
  );
}

function HighlightsList({
  highlights,
  count,
}: {
  highlights: Highlight[];
  pageId: string;
  count: number;
}) {
  return (
    <div className="flex max-h-[70vh] flex-col">
      <header className="border-border/60 flex items-center justify-between border-b px-4 py-3">
        <div>
          <div className="text-foreground text-sm font-semibold">Highlights</div>
          <div className="text-muted-foreground text-[11px]">
            {count === 0
              ? "None yet"
              : `${count} passage${count === 1 ? "" : "s"} pinned by readers`}
          </div>
        </div>
        <Highlighter className="text-muted-foreground size-4" />
      </header>
      {highlights.length === 0 ? (
        <div className="text-muted-foreground flex flex-col items-center gap-2 px-6 py-8 text-center text-xs">
          <div>Select any passage in the article to highlight it.</div>
          <div className="text-muted-foreground/70">Your choice is public and counted.</div>
        </div>
      ) : (
        <ul className="divide-border/60 flex flex-col divide-y overflow-y-auto">
          {highlights.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => {
                  jumpTo(`mark[data-highlight-id="${h.id}"]`, `[data-id="${h.blockId}"]`);
                }}
                className="hover:bg-accent/60 group flex w-full items-start gap-3 px-4 py-3 text-left transition"
              >
                <span
                  aria-hidden
                  className="mt-1.5 block size-2.5 shrink-0 rounded-full"
                  style={{ background: HIGHLIGHT_BG[h.color] ?? HIGHLIGHT_BG.default }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-foreground text-sm leading-snug">
                    &ldquo;{h.quote.length > 200 ? h.quote.slice(0, 200) + "…" : h.quote}
                    &rdquo;
                  </p>
                  <div className="text-muted-foreground mt-1.5 flex items-center gap-2 text-[10px]">
                    <span>
                      {new Date(h.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className="text-muted-foreground/50">·</span>
                    <span className="opacity-0 transition-opacity group-hover:opacity-100">
                      Click to jump →
                    </span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Smooth-scroll a target selector into view (preferring the exact span
 * over its containing block), then flash it briefly so the reader can
 * see where the jump landed. The flash uses a temporary ring class
 * that fades out after 900ms — pure CSS transition, no dep on Framer.
 */
function jumpTo(preferredSelector: string, fallbackSelector: string | null) {
  const el =
    document.querySelector<HTMLElement>(preferredSelector) ??
    (fallbackSelector ? document.querySelector<HTMLElement>(fallbackSelector) : null);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 120;
  window.scrollTo({ top, behavior: "smooth" });
  // Flash — a soft outline that fades out. Skip if the element already
  // has our flash class (double-click while animating).
  const FLASH = "octo-jump-flash";
  if (el.classList.contains(FLASH)) return;
  el.classList.add(FLASH);
  window.setTimeout(() => el.classList.remove(FLASH), 900);
}

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function RemarksPopover({ remarks }: { remarks: CommentDto[] }) {
  const count = remarks.length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="hover:bg-accent border-border text-muted-foreground flex size-8 items-center justify-center rounded border transition"
          aria-label={`${count} remark${count === 1 ? "" : "s"} on this page`}
          title={
            count === 0
              ? "No remarks yet — select any text and click Note to add one"
              : `${count} remark${count === 1 ? "" : "s"}`
          }
        >
          <MessageSquareText className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="start" className="w-96 p-0" sideOffset={12}>
        <div className="flex max-h-[70vh] flex-col">
          <header className="border-border/60 flex items-center justify-between border-b px-4 py-3">
            <div>
              <div className="text-foreground text-sm font-semibold">Remarks</div>
              <div className="text-muted-foreground text-[11px]">
                {count === 0 ? "None yet" : `${count} inline note${count === 1 ? "" : "s"}`}
              </div>
            </div>
            <MessageSquareText className="text-muted-foreground size-4" />
          </header>
          {count === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center gap-2 px-6 py-8 text-center text-xs">
              <div>Select any passage and click Note to attach a remark.</div>
            </div>
          ) : (
            <ul className="divide-border/60 flex flex-col divide-y overflow-y-auto">
              {remarks.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => {
                      const anchorSelector = r.anchor
                        ? `[data-id="${r.anchor.blockId}"]`
                        : null;
                      jumpTo(`span[data-remark-id="${r.id}"]`, anchorSelector);
                    }}
                    className="hover:bg-accent/60 group flex w-full items-start gap-3 px-4 py-3 text-left transition"
                  >
                    <Avatar className="size-6 shrink-0">
                      {r.authorAvatarUrl ? (
                        <AvatarImage src={r.authorAvatarUrl} alt={r.authorName} />
                      ) : null}
                      <AvatarFallback className="text-[9px] font-semibold">
                        {initials(r.authorName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      {r.anchor ? (
                        <blockquote className="border-foreground/30 text-muted-foreground border-l-2 pl-2 text-[11px] italic">
                          &ldquo;
                          {r.anchor.quote.length > 80
                            ? r.anchor.quote.slice(0, 80) + "…"
                            : r.anchor.quote}
                          &rdquo;
                        </blockquote>
                      ) : null}
                      <p className="text-foreground mt-1.5 whitespace-pre-wrap text-sm leading-snug">
                        {r.body}
                      </p>
                      <div className="text-muted-foreground mt-1 flex items-center gap-2 text-[10px]">
                        <span className="font-medium">{r.authorName}</span>
                        <span className="text-muted-foreground/50">·</span>
                        <span>
                          {new Date(r.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SharePopover({ publicUrl }: { publicUrl: string }) {
  const [copied, setCopied] = useState(false);
  const absoluteUrl =
    typeof window !== "undefined" ? new URL(publicUrl, window.location.origin).toString() : publicUrl;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Share"
          className="border-border hover:bg-accent text-muted-foreground flex size-8 items-center justify-center rounded border transition"
        >
          <Share2 className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-2 p-3" align="start" side="right">
        <div className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
          Share link
        </div>
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={absoluteUrl}
            className="border-border bg-muted flex-1 rounded border px-2 py-1 text-xs"
            onFocus={(e) => e.target.select()}
          />
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(absoluteUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                toast.error("Copy failed — select and Cmd/Ctrl+C.");
              }
            }}
          >
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
