/**
 * Everything below the body of a published note.
 *
 * Split into two exports so the layout can render them at different
 * scopes:
 *   - `ArticleBottomBar`   — column-scoped: counters row, boxed author
 *                            card, "More from" recent posts.
 *   - `MinimalPageFooter`  — page-scoped: single-line bottom bar with
 *                            copyright + tagline, mirrors the header's
 *                            edge-to-edge chrome.
 */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PageEngagementSummary } from "@octofocus/shared";
import { Button } from "@/components/ui/button";
import { AuthorCard } from "./author-card";
import { getUserRecentPostsApi, type RecentPostDto } from "../api/follows-api";

interface ArticleBottomBarProps {
  pageId: string;
  authorId: string;
  authorFirstName: string;
  workspaceSlug: string;
  publicUrl: string;
  engagement: PageEngagementSummary;
  isAuthenticated: boolean;
  currentUserId: string | null;
}

export function ArticleBottomBar({
  pageId,
  authorId,
  authorFirstName,
  workspaceSlug,
  publicUrl,
  engagement,
  isAuthenticated,
  currentUserId,
}: ArticleBottomBarProps) {
  const [recent, setRecent] = useState<RecentPostDto[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getUserRecentPostsApi(authorId)
      .then((r) => !cancelled && setRecent(r.filter((p) => p.id !== pageId).slice(0, 4)))
      .catch(() => setRecent([]));
    return () => {
      cancelled = true;
    };
  }, [authorId, pageId]);

  return (
    <div className="border-border flex flex-col gap-8 border-t pt-10">
      <div className="text-muted-foreground flex flex-wrap items-center gap-6 text-xs">
        <span>
          <span className="text-foreground font-semibold tabular-nums">
            {engagement.applauseCount}
          </span>{" "}
          applause
        </span>
        <span>
          <span className="text-foreground font-semibold tabular-nums">
            {engagement.highlightCount}
          </span>{" "}
          highlights
        </span>
        <span>
          <span className="text-foreground font-semibold tabular-nums">
            {engagement.commentCount}
          </span>{" "}
          responses
        </span>
        <div className="ml-auto">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-3 text-xs"
            onClick={async () => {
              const absolute =
                typeof window !== "undefined"
                  ? new URL(publicUrl, window.location.origin).toString()
                  : publicUrl;
              try {
                await navigator.clipboard.writeText(absolute);
              } catch {
                // silent — copy button on the rail also exists
              }
            }}
          >
            Copy link
          </Button>
        </div>
      </div>

      <AuthorCard
        authorId={authorId}
        isAuthenticated={isAuthenticated}
        currentUserId={currentUserId}
        publicUrl={publicUrl}
        variant="boxed"
      />

      {recent && recent.length > 0 ? (
        <div className="border-border flex flex-col gap-3 border-t pt-6">
          <div className="text-muted-foreground text-[10px] font-medium uppercase tracking-[0.12em]">
            More from {authorFirstName}
          </div>
          <ul className="flex flex-col divide-y">
            {recent.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-2.5">
                <Link
                  href={p.publicSlug ? `/p/${workspaceSlug}/${p.publicSlug}` : "#"}
                  className="text-foreground hover:underline text-sm font-medium"
                >
                  {p.title}
                </Link>
                {p.publishedAt ? (
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {new Date(p.publishedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Edge-to-edge bottom bar for the whole page. Same visual chrome as
 * the public header (border-top, backdrop, muted text) so the reader
 * feels bookended.
 */
export function MinimalPageFooter() {
  return (
    <footer className="border-border/60 bg-background/85 mt-16 border-t backdrop-blur">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center gap-1 px-6 py-6 text-[11px] md:flex-row md:items-center md:justify-between md:px-10">
        <div>© {new Date().getFullYear()} OctoFocusAI</div>
        <div className="text-muted-foreground/70">
          Published from a workspace note — changes propagate live.
        </div>
      </div>
    </footer>
  );
}
