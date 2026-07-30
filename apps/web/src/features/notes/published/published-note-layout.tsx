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

import { useEffect, useMemo, useRef, useState } from "react";
import type { Comment as CommentDto, Highlight, PageEngagementSummary } from "@octofocus/shared";
import { NotesReadOnly } from "@/features/public/components/notes-readonly";
import type { PageData } from "@/features/public/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  getPageEngagementApi,
  listCommentsApi,
  listHighlightsApi,
} from "../api/engagement-api";
import { collectSections, computeReadingMinutes } from "../lib/derive-published-meta";
import { useNoteTypography } from "../typography/use-note-typography";
import { CommentsPanel } from "./comments-panel";
import { HighlightMenu } from "./highlight-menu";
import { HighlightOverlay } from "./highlight-overlay";
import { LeftEngagementRail } from "./left-engagement-rail";
import { ArticleBottomBar, MinimalPageFooter } from "./published-footer";
import { PublishedHeader } from "./published-header";
import { RemarkOverlay } from "./remark-overlay";
import { RemarkPopover } from "./remark-popover";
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
    upvoteCount: page.upvoteCount,
    downvoteCount: page.downvoteCount,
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

  // Highlights — fetched once, mutated locally when the reader adds one.
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  useEffect(() => {
    if (!page.highlightsEnabled) return;
    let cancelled = false;
    listHighlightsApi(page.id)
      .then((rows) => !cancelled && setHighlights(rows))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [page.id, page.highlightsEnabled]);

  // Anchored remarks (comments with an anchor) — rendered inline as
  // dotted underlines; the non-anchored comments still flow to the
  // bottom-of-article CommentsPanel.
  const [anchoredRemarks, setAnchoredRemarks] = useState<CommentDto[]>([]);
  const [openRemark, setOpenRemark] = useState<{
    remark: CommentDto;
    anchor: HTMLElement;
  } | null>(null);

  useEffect(() => {
    if (!page.commentsEnabled) return;
    let cancelled = false;
    listCommentsApi(page.id)
      .then((rows) => {
        if (cancelled) return;
        const walk = (list: CommentDto[]): CommentDto[] => {
          const out: CommentDto[] = [];
          for (const c of list) {
            if (c.anchor) out.push(c);
            out.push(...walk(c.replies));
          }
          return out;
        };
        setAnchoredRemarks(walk(rows));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [page.id, page.commentsEnabled]);

  const articleRef = useRef<HTMLElement | null>(null);

  // The right-rail bar-stack is our scroll indicator on this surface,
  // so hide the browser's native scrollbar while the reader is mounted.
  useEffect(() => {
    const cls = "octo-hide-scrollbar";
    document.documentElement.classList.add(cls);
    return () => document.documentElement.classList.remove(cls);
  }, []);

  const sections = useMemo(() => collectSections(page.document), [page.document]);
  const readingMinutes = useMemo(() => computeReadingMinutes(page.contentMd), [page.contentMd]);

  const kicker = useMemo(() => {
    const parts: string[] = [];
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

      {/* The reader typography picker + Sign in both live in the shared
          public layout header (see `_components/public-header-actions.tsx`)
          so they don't overlap. Nothing floats here anymore. */}

      <div className="mx-auto grid max-w-[90rem] gap-8 px-6 pt-12 md:grid-cols-[3rem_minmax(0,1fr)] md:px-10">
        {/* Left rail — sticky, engagement affordances. */}
        <LeftEngagementRail
          pageId={page.id}
          publicUrl={publicUrl}
          isAuthenticated={!!viewer}
          initial={engagement}
          applauseEnabled={page.applauseEnabled}
          highlightsEnabled={page.highlightsEnabled}
          commentsEnabled={page.commentsEnabled}
          highlights={highlights}
          remarks={anchoredRemarks}
        />

        {/* Article body — reader typography applied via style vars.
            `style.maxWidth` reads from --reader-content-width (set by
            the typography picker's Width control); no hard-coded max-w
            here or the Tailwind class would win specificity.
            The `reader-typography` class propagates --font-reader-* into
            BlockNote's own container. */}
        <article
          ref={articleRef}
          style={style}
          className="reader-typography min-w-0 justify-self-center pb-16"
          suppressHydrationWarning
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
            <NotesReadOnly initialContent={page.document} embedded />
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

          <ArticleBottomBar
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
      </div>

      {/* The scroll-spy TOC (TableOfContentsRail) is rendered by
          NotesReadOnly in embedded mode — positioned:fixed on the
          viewport's right edge, where the browser scrollbar sat. */}

      {/* Highlights UX — read-time overlay + selection-driven creator.
          Both scope to the article ref so they never trigger on the
          rails or the footer. */}
      {page.highlightsEnabled ? (
        <HighlightOverlay highlights={highlights} scopeRef={articleRef} />
      ) : null}

      {page.commentsEnabled ? (
        <>
          <RemarkOverlay
            remarks={anchoredRemarks}
            scopeRef={articleRef}
            onClick={(remark, anchor) => setOpenRemark({ remark, anchor })}
          />
          {openRemark ? (
            <RemarkPopover
              remark={openRemark.remark}
              anchor={openRemark.anchor}
              onClose={() => setOpenRemark(null)}
            />
          ) : null}
        </>
      ) : null}

      {(page.highlightsEnabled || page.commentsEnabled) && (
        <HighlightMenu
          pageId={page.id}
          publicUrl={publicUrl}
          isAuthenticated={!!viewer}
          scopeRef={articleRef}
          onHighlightCreated={(h) => {
            setHighlights((prev) => [...prev, h]);
            setEngagement((prev) => ({
              ...prev,
              highlightCount: prev.highlightCount + 1,
            }));
          }}
          onRemarkCreated={(c) => {
            setAnchoredRemarks((prev) => (c.anchor ? [...prev, c] : prev));
            setEngagement((prev) => ({
              ...prev,
              commentCount: prev.commentCount + 1,
            }));
          }}
        />
      )}

      {/* Edge-to-edge bottom bar — mirrors the header's chrome. */}
      <MinimalPageFooter />
    </div>
  );
}
