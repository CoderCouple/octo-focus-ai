/**
 * Client-side fetchers for the notes engagement surface — votes,
 * highlights, comments. Every call includes the Supabase bearer token
 * when a session exists; the server accepts anon reads on the GET
 * endpoints and personalises the payload when a token is present.
 */
import type {
  Comment,
  CommentCreate,
  CommentUpdate,
  Highlight,
  HighlightCreate,
  PageEngagementSummary,
  VoteValue,
} from "@octofocus/shared";
import { env } from "@/lib/env";
import { unwrapBaseResponse } from "@/lib/api/base-response";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

async function clientFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (!headers.has("content-type") && init.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  if (session) headers.set("authorization", `Bearer ${session.access_token}`);
  const res = await fetch(`${env.API_URL}${path}`, { ...init, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `${res.status}`;
    throw new Error(`OctoFocusAI API ${path} ${res.status}: ${message}`);
  }
  return unwrapBaseResponse<T>(body, path);
}

// ─── Summary ─────────────────────────────────────────────────────────

export function getPageEngagementApi(pageId: string): Promise<PageEngagementSummary> {
  return clientFetch<PageEngagementSummary>(`/pages/${pageId}/engagement`);
}

// ─── Votes ───────────────────────────────────────────────────────────

export function votePageApi(pageId: string, value: VoteValue): Promise<PageEngagementSummary> {
  return clientFetch<PageEngagementSummary>(`/pages/${pageId}/vote`, {
    method: "POST",
    body: JSON.stringify({ value }),
  });
}

export function unvotePageApi(pageId: string): Promise<PageEngagementSummary> {
  return clientFetch<PageEngagementSummary>(`/pages/${pageId}/vote`, {
    method: "DELETE",
  });
}

// ─── Highlights ──────────────────────────────────────────────────────

export function listHighlightsApi(pageId: string): Promise<Highlight[]> {
  return clientFetch<Highlight[]>(`/pages/${pageId}/highlights`);
}

export function createHighlightApi(
  pageId: string,
  body: HighlightCreate,
): Promise<Highlight> {
  return clientFetch<Highlight>(`/pages/${pageId}/highlights`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function deleteHighlightApi(pageId: string, highlightId: string): Promise<void> {
  return clientFetch<void>(`/pages/${pageId}/highlights/${highlightId}`, {
    method: "DELETE",
  });
}

// ─── Comments ────────────────────────────────────────────────────────

export function listCommentsApi(pageId: string): Promise<Comment[]> {
  return clientFetch<Comment[]>(`/pages/${pageId}/comments`);
}

export function createCommentApi(pageId: string, body: CommentCreate): Promise<Comment> {
  return clientFetch<Comment>(`/pages/${pageId}/comments`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateCommentApi(
  pageId: string,
  commentId: string,
  body: CommentUpdate,
): Promise<Comment> {
  return clientFetch<Comment>(`/pages/${pageId}/comments/${commentId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteCommentApi(pageId: string, commentId: string): Promise<void> {
  return clientFetch<void>(`/pages/${pageId}/comments/${commentId}`, {
    method: "DELETE",
  });
}
