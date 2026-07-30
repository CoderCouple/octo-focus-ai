/**
 * Full published-note experience. Composes:
 *   - ScrollProgressBar          (hairline, published only)
 *   - Grid: [left rail] [article] [right rail]
 *   - PublishedHeader + BlockNote read-only body + CommentsPanel + PublishedFooter
 *
 * `useNoteTypography` provides the CSS vars the whole article inherits;
 * the size / family / line-height picker floats top-right so both
 * anon and authed readers can adjust their read.
 *
 * Data flow:
 *   - Engagement + comments enable/disable per-page toggles come from
 *     the PageData row (already extended in `types.ts`).
 *   - Initial engagement summary is fetched client-side on mount to
 *     capture `currentUserVote` for the viewer.
 *   - Auth-gated actions ping the same summary endpoint so the UI
 *     always shows fresh counts + vote state.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import type { PageEngagementSummary } from "@octofocus/shared";
import { NotesReadOnly } from "@/features/public/components/notes-readonly";
import type { PageData } from "@/features/public/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { getPageEngagementApi } from "../api/engagement-api";
import { collectSections, computeReadingMinutes } from "../lib/derive-published-meta";
import { TypographyPicker } from "../typography/typography-picker";
import { useNoteTypography } from "../typography/use-note-typography";
import { CommentsPanel } from "./comments-panel";
import { LeftEngagementRail } from "./left-engagement-rail";
import { PublishedFooter } from "./published-footer";
import { PublishedHeader } from "./published-header";
import { RightTocRail } from "./right-toc-rail";
import { ScrollProgressBar } from "./scroll-progress-bar";

interface PublishedNoteLayoutProps {
  page: PageData;
  workspaceSlug: string;
}

export function PublishedNoteLayout({ page, workspaceSlug }: PublishedNoteLayoutProps) {
  const { style } = useNoteTypography();

  const [viewer, setViewer] = useState<{ id: string; email: string } | null>(null);
  const [viewerReady, setViewerReady] = useState(false);
  const [engagement, setEngagement] = useState<PageEngagementSummary>({
    applauseCount: page.applauseCount,
    highlightCount: page.highlightCount,
    commentCount: page.commentCount,
    viewCount: page.viewCount,
    currentUserVote: null,
  });

  // Detect viewer identity for the auth-wall / follow / vote flows.
  useEffect(() => {
    let cancelled = false;
    const supabase = createSupabaseBrowserClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (data.user) {
        setViewer({ id: `usr_${data.user.id}`, email: data.user.email ?? "" });
      }
      setViewerReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Personalise the engagement summary once we know whether we have a token.
  useEffect(() => {
    if (!viewerReady) return;
    let cancelled = false;
    getPageEngagementApi(page.id)
      .then((s) => !cancelled && setEngagement(s))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [page.id, viewerReady]);

  const sections = useMemo(() => collectSections(page.document), [page.document]);
  const readingMinutes = useMemo(() => computeReadingMinutes(page.contentMd), [page.contentMd]);

  const kicker = useMemo(() => {
    const parts: string[] = ["Research"];
    const dt = page.publishedAt ? new Date(page.publishedAt) : null;
    if (dt) {
      parts.push(
        dt.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      );
    }
    parts.push(`${readingMinutes} min read`);
    return parts.join(" · ").toUpperCase();
  }, [page.publishedAt, readingMinutes]);

  const publicUrl = `/p/${workspaceSlug}/${page.publicSlug}`;

  return (
    <div className="bg-background text-foreground min-h-svh">
      <ScrollProgressBar />

      {/* Floating typography picker — top-right of viewport, always accessible. */}
      <div className="fixed right-4 top-4 z-40 hidden md:block">
        <TypographyPicker />
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 pt-24 md:grid-cols-[3rem_minmax(0,1fr)] md:px-10 lg:grid-cols-[3rem_minmax(0,1fr)_16rem]">
        {/* Left rail — sticky, engagement affordances. */}
        <LeftEngagementRail
          pageId={page.id}
          publicUrl={publicUrl}
          isAuthenticated={!!viewer}
          initial={engagement}
          applauseEnabled={page.applauseEnabled}
          highlightsEnabled={page.highlightsEnabled}
        />

        {/* Article body — reader typography applied via style vars. */}
        <article
          style={style}
          className="min-w-0 max-w-[42rem] justify-self-center pb-16"
        >
          <PublishedHeader
            kicker={kicker}
            title={page.title}
            authorId={page.createdByUserId}
            isAuthenticated={!!viewer}
            currentUserId={viewer?.id ?? null}
            publicUrl={publicUrl}
          />
          <div className="prose prose-neutral dark:prose-invert mt-8 max-w-none">
            <NotesReadOnly initialContent={page.document} />
          </div>

          {page.commentsEnabled ? (
            <CommentsPanel
              pageId={page.id}
              isAuthenticated={!!viewer}
              currentUserId={viewer?.id ?? null}
              pageAuthorId={page.createdByUserId}
              publicUrl={publicUrl}
            />
          ) : null}

          <PublishedFooter
            pageId={page.id}
            authorId={page.createdByUserId}
            authorFirstName="the author"
            workspaceSlug={workspaceSlug}
            publicUrl={publicUrl}
            engagement={engagement}
            isAuthenticated={!!viewer}
            currentUserId={viewer?.id ?? null}
          />
        </article>

        {/* Right rail — sticky TOC, hidden on md and below. */}
        <RightTocRail
          sections={sections}
          footnote="Select any passage to highlight it — highlights are public and counted."
        />
      </div>
    </div>
  );
}
