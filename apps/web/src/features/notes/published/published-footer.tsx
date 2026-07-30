/**
 * Everything below the body: applause + highlights + responses counters
 * row, boxed author bio, "More from" recent posts, and the tall
 * marketing footer with product / writing / company columns.
 * Matches design screen 2.
 */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PageEngagementSummary } from "@octofocus/shared";
import { Button } from "@/components/ui/button";
import { AuthorCard } from "./author-card";
import { getUserRecentPostsApi, type RecentPostDto } from "../api/follows-api";

interface PublishedFooterProps {
  pageId: string;
  authorId: string;
  authorFirstName: string;
  workspaceSlug: string;
  publicUrl: string;
  engagement: PageEngagementSummary;
  isAuthenticated: boolean;
  currentUserId: string | null;
}

export function PublishedFooter({
  pageId,
  authorId,
  authorFirstName,
  workspaceSlug,
  publicUrl,
  engagement,
  isAuthenticated,
  currentUserId,
}: PublishedFooterProps) {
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
    <>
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

      <MarketingFooter publicUrl={publicUrl} />
    </>
  );
}

function MarketingFooter({ publicUrl }: { publicUrl: string }) {
  return (
    <footer className="bg-foreground text-background mt-16 px-6 py-16 md:px-12">
      <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span className="bg-background text-foreground grid size-6 place-items-center rounded-md text-xs">
              ○
            </span>
            OctoFocusAI
          </div>
          <p className="max-w-xs font-serif text-2xl leading-tight md:text-3xl">
            Notes, canvas and agents. Published live, nothing silent.
          </p>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              // Wire to your existing waitlist endpoint later — no-op for now.
            }}
          >
            <input
              type="email"
              placeholder="you@work.com"
              className="border-background/30 bg-transparent placeholder:text-background/50 flex-1 rounded border px-3 py-2 text-sm"
            />
            <Button
              type="submit"
              variant="secondary"
              className="bg-background text-foreground hover:bg-background/90"
            >
              Subscribe
            </Button>
          </form>
          <p className="text-background/60 text-xs">
            New research posts, roughly twice a month. No drip campaigns.
          </p>
        </div>

        <FooterColumn
          title="Product"
          items={[
            { label: "Notes", href: "/workspace/notes" },
            { label: "Canvas", href: "/workspace/canvas" },
            { label: "Composer", href: "/workspace/composer" },
            { label: "Meetings", href: "/workspace/meetings" },
            { label: "Transformer", href: "/workspace/transformer" },
          ]}
        />
        <FooterColumn
          title="Writing"
          items={[
            { label: "All posts", href: "/writing" },
            { label: "Research", href: "/writing/research" },
            { label: "Changelog", href: "/changelog" },
            { label: "RSS feed", href: "/rss.xml" },
          ]}
        />
        <FooterColumn
          title="Company"
          items={[
            { label: "About", href: "/about" },
            { label: "Contact", href: "/contact" },
            { label: "Privacy", href: "/privacy" },
            { label: "Terms", href: "/terms" },
          ]}
        />
      </div>

      <div className="border-background/20 mx-auto mt-14 flex max-w-5xl flex-col gap-2 border-t pt-6 text-xs md:flex-row md:items-center md:justify-between">
        <div>
          © {new Date().getFullYear()} OctoFocusAI ·{" "}
          <span className="text-background/60">Published from a workspace note — changes propagate live.</span>
        </div>
        <div className="text-background/60 truncate">
          {typeof window !== "undefined"
            ? new URL(publicUrl, window.location.origin).host + publicUrl
            : publicUrl}
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  items,
}: {
  title: string;
  items: { label: string; href: string }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-background/60 text-[10px] font-medium uppercase tracking-[0.12em]">
        {title}
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="text-background/90 hover:text-background">
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
