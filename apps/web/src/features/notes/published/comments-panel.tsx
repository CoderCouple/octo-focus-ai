/**
 * Comments UI for published notes. Renders a flat list of top-level
 * responses with optional single-level nested replies. Anon visitors
 * see the composer but tapping it triggers the auth wall.
 *
 * Backed by /pages/:id/comments — read is public, writes require auth.
 * Optimistic insert; on failure the reply is rolled back and a toast
 * shows the reason.
 */
"use client";

import { formatDistanceToNow } from "date-fns";
import { MessageSquare, Reply, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Comment } from "@octofocus/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  createCommentApi,
  deleteCommentApi,
  listCommentsApi,
} from "../api/engagement-api";
import { AuthWall } from "./auth-wall";

interface CommentsPanelProps {
  pageId: string;
  isAuthenticated: boolean;
  currentUserId: string | null;
  pageAuthorId: string;
  publicUrl: string;
}

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

export function CommentsPanel({
  pageId,
  isAuthenticated,
  currentUserId,
  pageAuthorId,
  publicUrl,
}: CommentsPanelProps) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const rows = await listCommentsApi(pageId);
      // Only surface page-level responses here. Anchored remarks live
      // inline in the article via RemarkOverlay + the left-rail remarks
      // popover, so they shouldn't clutter the bottom thread.
      const pageLevel = rows.filter((c) => !c.anchor);
      setComments(pageLevel);
    } catch {
      setComments([]);
    }
  }, [pageId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const total = countComments(comments ?? []);

  return (
    <section className="border-border flex flex-col gap-6 border-t py-10">
      <div className="text-muted-foreground flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em]">
        <MessageSquare className="size-3.5" />
        {total} response{total === 1 ? "" : "s"}
      </div>

      <NewCommentComposer
        isAuthenticated={isAuthenticated}
        publicUrl={publicUrl}
        busy={busy}
        onSubmit={async (body) => {
          setBusy(true);
          try {
            const fresh = await createCommentApi(pageId, { body });
            setComments((prev) => (prev ? [fresh, ...prev] : [fresh]));
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not post response.");
          } finally {
            setBusy(false);
          }
        }}
      />

      {comments === null ? (
        <div className="text-muted-foreground text-xs">Loading responses…</div>
      ) : comments.length === 0 ? (
        <div className="text-muted-foreground text-sm">Be the first to respond.</div>
      ) : (
        <ul className="flex flex-col gap-6">
          {comments.map((c) => (
            <CommentRow
              key={c.id}
              pageId={pageId}
              comment={c}
              isAuthenticated={isAuthenticated}
              currentUserId={currentUserId}
              pageAuthorId={pageAuthorId}
              publicUrl={publicUrl}
              onChanged={reload}
              depth={0}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface CommentRowProps {
  pageId: string;
  comment: Comment;
  isAuthenticated: boolean;
  currentUserId: string | null;
  pageAuthorId: string;
  publicUrl: string;
  onChanged: () => void;
  depth: number;
}

function CommentRow({
  pageId,
  comment,
  isAuthenticated,
  currentUserId,
  pageAuthorId,
  publicUrl,
  onChanged,
  depth,
}: CommentRowProps) {
  const [replying, setReplying] = useState(false);
  const [busy, setBusy] = useState(false);
  const canDelete = currentUserId === comment.userId || currentUserId === pageAuthorId;

  return (
    <li className={depth > 0 ? "border-border ml-6 border-l pl-4" : ""}>
      <div className="flex gap-3">
        <Avatar className="size-7 shrink-0">
          {comment.authorAvatarUrl ? (
            <AvatarImage src={comment.authorAvatarUrl} alt={comment.authorName} />
          ) : null}
          <AvatarFallback className="text-[10px] font-semibold">
            {initials(comment.authorName)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-foreground text-sm font-medium">{comment.authorName}</span>
            <span className="text-muted-foreground text-[11px]">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
              {comment.editedAt ? " · edited" : ""}
            </span>
          </div>
          <p className="text-foreground mt-1 whitespace-pre-wrap text-sm leading-relaxed">
            {comment.body}
          </p>
          <div className="text-muted-foreground mt-1.5 flex items-center gap-3 text-xs">
            {depth === 0 ? (
              <button
                type="button"
                onClick={() => (isAuthenticated ? setReplying((v) => !v) : undefined)}
                className="hover:text-foreground inline-flex items-center gap-1"
              >
                <Reply className="size-3" />
                {isAuthenticated ? "Reply" : (
                  <AuthWall action="reply" returnTo={publicUrl}>
                    <span>Reply</span>
                  </AuthWall>
                )}
              </button>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={async () => {
                  if (busy) return;
                  setBusy(true);
                  try {
                    await deleteCommentApi(pageId, comment.id);
                    onChanged();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Delete failed.");
                  } finally {
                    setBusy(false);
                  }
                }}
                className="hover:text-destructive inline-flex items-center gap-1"
              >
                <Trash2 className="size-3" />
                Delete
              </button>
            ) : null}
          </div>
          {replying ? (
            <div className="mt-3">
              <NewCommentComposer
                isAuthenticated
                publicUrl={publicUrl}
                busy={busy}
                parentPreview={comment.authorName}
                onCancel={() => setReplying(false)}
                onSubmit={async (body) => {
                  setBusy(true);
                  try {
                    await createCommentApi(pageId, { body, parentId: comment.id });
                    setReplying(false);
                    onChanged();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Reply failed.");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </div>
          ) : null}
        </div>
      </div>
      {comment.replies.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-4">
          {comment.replies.map((child) => (
            <CommentRow
              key={child.id}
              pageId={pageId}
              comment={child}
              isAuthenticated={isAuthenticated}
              currentUserId={currentUserId}
              pageAuthorId={pageAuthorId}
              publicUrl={publicUrl}
              onChanged={onChanged}
              depth={depth + 1}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

interface ComposerProps {
  isAuthenticated: boolean;
  publicUrl: string;
  busy: boolean;
  parentPreview?: string;
  onSubmit: (body: string) => Promise<void> | void;
  onCancel?: () => void;
}

function NewCommentComposer({
  isAuthenticated,
  publicUrl,
  busy,
  parentPreview,
  onSubmit,
  onCancel,
}: ComposerProps) {
  const [text, setText] = useState("");
  const disabled = busy || text.trim().length === 0;

  if (!isAuthenticated) {
    return (
      <AuthWall action="join the discussion" returnTo={publicUrl}>
        <div className="border-border text-muted-foreground w-full cursor-pointer rounded border px-3 py-3 text-sm">
          {parentPreview ? `Reply to ${parentPreview}…` : "Sign in to write a response…"}
        </div>
      </AuthWall>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={parentPreview ? `Reply to ${parentPreview}…` : "Write a response…"}
        rows={parentPreview ? 3 : 4}
        className="text-sm"
      />
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        ) : null}
        <Button
          size="sm"
          disabled={disabled}
          onClick={async () => {
            await onSubmit(text.trim());
            setText("");
          }}
        >
          {parentPreview ? "Reply" : "Publish response"}
        </Button>
      </div>
    </div>
  );
}

function countComments(tree: Comment[]): number {
  let n = 0;
  const walk = (list: Comment[]) => {
    for (const c of list) {
      n += 1;
      if (c.replies.length) walk(c.replies);
    }
  };
  walk(tree);
  return n;
}
