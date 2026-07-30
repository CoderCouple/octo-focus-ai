/**
 * Sticky left rail with the three reader affordances the design calls
 * out — applause (upvote/downvote), highlight count, share. Live
 * counts read from an in-memory engagement store seeded from the
 * server; writes go through the client API + update the store
 * optimistically.
 *
 * Anon visitors see the buttons but tapping any writes triggers an
 * inline AuthWall pointing at /login with the return path.
 */
"use client";

import { Check, ChevronDown, ChevronUp, Copy, Highlighter, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { PageEngagementSummary } from "@octofocus/shared";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { unvotePageApi, votePageApi } from "../api/engagement-api";
import { AuthWall } from "./auth-wall";

interface LeftEngagementRailProps {
  pageId: string;
  publicUrl: string;
  isAuthenticated: boolean;
  initial: PageEngagementSummary;
  applauseEnabled: boolean;
  highlightsEnabled: boolean;
}

export function LeftEngagementRail({
  pageId,
  publicUrl,
  isAuthenticated,
  initial,
  applauseEnabled,
  highlightsEnabled,
}: LeftEngagementRailProps) {
  const [state, setState] = useState<PageEngagementSummary>(initial);
  const [busy, setBusy] = useState(false);

  const applyVote = async (next: 1 | -1) => {
    if (busy) return;
    setBusy(true);
    const isTogglingOff = state.currentUserVote === next;
    // Optimistic — assume success, revert on failure.
    setState((prev) => ({
      ...prev,
      currentUserVote: isTogglingOff ? null : next,
      applauseCount:
        prev.applauseCount +
        (isTogglingOff ? -next : next - (prev.currentUserVote ?? 0)),
    }));
    try {
      const fresh = isTogglingOff
        ? await unvotePageApi(pageId)
        : await votePageApi(pageId, next);
      setState(fresh);
    } catch (err) {
      // Snap back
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
      <ChevronUp className="size-4" />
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
      <ChevronDown className="size-4" />
    </button>
  );

  return (
    <aside className="sticky top-24 hidden flex-col items-center gap-6 self-start lg:flex">
      {applauseEnabled ? (
        <div className="flex flex-col items-center gap-1.5">
          {isAuthenticated ? (
            upBtn
          ) : (
            <AuthWall action="upvote this post" returnTo={publicUrl}>
              {upBtn}
            </AuthWall>
          )}
          <span className="text-foreground text-xs font-medium tabular-nums">
            {state.applauseCount}
          </span>
          {isAuthenticated ? (
            downBtn
          ) : (
            <AuthWall action="react to this post" returnTo={publicUrl}>
              {downBtn}
            </AuthWall>
          )}
        </div>
      ) : null}

      {highlightsEnabled ? (
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex size-8 items-center justify-center rounded border">
            <Highlighter className="text-muted-foreground size-4" />
          </div>
          <span className="text-foreground text-xs font-medium tabular-nums">
            {state.highlightCount}
          </span>
        </div>
      ) : null}

      <SharePopover publicUrl={publicUrl} />
    </aside>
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
