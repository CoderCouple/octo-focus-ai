/**
 * Notes engagement business logic: votes (upvote/downvote), highlights,
 * and comments on published pages. Reads are open (subject to page
 * visibility); writes require an authenticated user and, for the
 * write-only actions, the corresponding per-page toggle to be enabled
 * (`applauseEnabled` / `highlightsEnabled` / `commentsEnabled`).
 */
import { Injectable } from "@nestjs/common";
import type {
  Comment as CommentDto,
  CommentCreate,
  CommentUpdate,
  Highlight,
  HighlightColor,
  HighlightCreate,
  PageEngagementSummary,
  VoteValue,
} from "@octofocus/shared";
import { BadRequest, Forbidden, NotFound } from "../common/error/error-factory";
import { EngagementRepository, type CommentRow } from "../db/repository/engagement.repository";
import { PagesRepository } from "../db/repository/pages.repository";

@Injectable()
export class EngagementService {
  constructor(
    private readonly pagesRepo: PagesRepository,
    private readonly engagement: EngagementRepository,
  ) {}

  // ─── Summary (read) ────────────────────────────────────────────────

  async summary(pageId: string, viewerUserId?: string): Promise<PageEngagementSummary> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    let currentUserVote: VoteValue | null = null;
    if (viewerUserId) {
      const row = await this.engagement.findVote(pageId, viewerUserId);
      if (row) currentUserVote = row.value === 1 ? 1 : -1;
    }
    return {
      applauseCount: page.applauseCount,
      upvoteCount: page.upvoteCount,
      downvoteCount: page.downvoteCount,
      highlightCount: page.highlightCount,
      commentCount: page.commentCount,
      viewCount: page.viewCount,
      currentUserVote,
    };
  }

  // ─── Votes ─────────────────────────────────────────────────────────

  async vote(pageId: string, userId: string, value: VoteValue): Promise<PageEngagementSummary> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    if (page.visibility !== "public" && page.createdByUserId !== userId) {
      throw Forbidden("Vote only on published pages.");
    }
    if (!page.applauseEnabled) throw Forbidden("Applause disabled by the author.");
    await this.engagement.upsertVote(pageId, userId, value);
    return this.summary(pageId, userId);
  }

  async unvote(pageId: string, userId: string): Promise<PageEngagementSummary> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    await this.engagement.deleteVote(pageId, userId);
    return this.summary(pageId, userId);
  }

  // ─── Highlights ────────────────────────────────────────────────────

  async listHighlights(pageId: string): Promise<Highlight[]> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    if (!page.highlightsEnabled) return [];
    const rows = await this.engagement.listHighlights(pageId);
    return rows.map((r) => ({
      id: r.id,
      pageId: r.pageId,
      userId: r.userId,
      blockId: r.blockId,
      startOffset: r.startOffset,
      endOffset: r.endOffset,
      quote: r.quote,
      color: r.color as HighlightColor,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createHighlight(
    pageId: string,
    userId: string,
    input: HighlightCreate,
  ): Promise<Highlight> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    if (page.visibility !== "public") throw Forbidden("Highlight only public pages.");
    if (!page.highlightsEnabled) throw Forbidden("Highlights disabled by the author.");
    if (input.endOffset <= input.startOffset) {
      throw BadRequest("Highlight end must come after its start.");
    }
    const row = await this.engagement.insertHighlight({
      pageId,
      userId,
      blockId: input.blockId,
      startOffset: input.startOffset,
      endOffset: input.endOffset,
      quote: input.quote,
      color: input.color,
    });
    return {
      id: row.id,
      pageId: row.pageId,
      userId: row.userId,
      blockId: row.blockId,
      startOffset: row.startOffset,
      endOffset: row.endOffset,
      quote: row.quote,
      color: row.color as HighlightColor,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async deleteHighlight(pageId: string, highlightId: string, userId: string): Promise<void> {
    const hl = await this.engagement.findHighlight(highlightId);
    if (!hl) throw NotFound("Highlight not found.");
    if (hl.pageId !== pageId) throw BadRequest("Highlight/page mismatch.");
    if (hl.userId !== userId) throw Forbidden("Only the highlight author can delete it.");
    await this.engagement.deleteHighlight(highlightId, pageId);
  }

  // ─── Comments ──────────────────────────────────────────────────────

  async listComments(pageId: string): Promise<CommentDto[]> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    if (!page.commentsEnabled) return [];
    const rows = await this.engagement.listComments(pageId);
    return toCommentTree(rows);
  }

  async createComment(
    pageId: string,
    userId: string,
    input: CommentCreate,
  ): Promise<CommentDto> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    if (page.visibility !== "public") throw Forbidden("Comment only on published pages.");
    if (!page.commentsEnabled) throw Forbidden("Comments disabled by the author.");
    if (input.parentId) {
      const parent = await this.engagement.findComment(input.parentId);
      if (!parent || parent.pageId !== pageId) throw BadRequest("Invalid parent comment.");
      if (parent.parentId) throw BadRequest("Only one level of nesting is supported.");
    }
    if (input.anchor && input.anchor.endOffset <= input.anchor.startOffset) {
      throw BadRequest("Remark anchor end must come after its start.");
    }
    const row = await this.engagement.insertComment({
      pageId,
      userId,
      parentId: input.parentId ?? null,
      body: input.body,
      anchor: input.anchor ?? null,
    });
    return toCommentDto(row, []);
  }

  async updateComment(
    pageId: string,
    commentId: string,
    userId: string,
    input: CommentUpdate,
  ): Promise<CommentDto> {
    const existing = await this.engagement.findComment(commentId);
    if (!existing || existing.pageId !== pageId) throw NotFound("Comment not found.");
    if (existing.userId !== userId) throw Forbidden("Only the comment author can edit.");
    if (existing.deletedAt) throw BadRequest("Cannot edit a deleted comment.");
    await this.engagement.updateComment(commentId, input.body);
    // Refetch enriched row for consistent DTO shape.
    const rows = await this.engagement.listComments(pageId);
    const tree = toCommentTree(rows);
    const found = findInTree(tree, commentId);
    if (!found) throw NotFound("Comment vanished mid-update.");
    return found;
  }

  async deleteComment(pageId: string, commentId: string, userId: string): Promise<void> {
    const existing = await this.engagement.findComment(commentId);
    if (!existing || existing.pageId !== pageId) throw NotFound("Comment not found.");
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound("Page not found.");
    if (existing.userId !== userId && page.createdByUserId !== userId) {
      throw Forbidden("Only the comment author or page author can delete.");
    }
    await this.engagement.softDeleteComment(commentId, pageId);
  }
}

function toCommentDto(row: CommentRow, replies: CommentDto[]): CommentDto {
  const anchor =
    row.anchorBlockId !== null &&
    row.anchorStartOffset !== null &&
    row.anchorEndOffset !== null &&
    row.anchorQuote !== null
      ? {
          blockId: row.anchorBlockId,
          startOffset: row.anchorStartOffset,
          endOffset: row.anchorEndOffset,
          quote: row.anchorQuote,
        }
      : null;
  return {
    id: row.id,
    pageId: row.pageId,
    userId: row.userId,
    authorName: row.authorName,
    authorAvatarUrl: row.authorAvatarUrl,
    parentId: row.parentId,
    body: row.body,
    anchor,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
    deletedAt: row.deletedAt?.toISOString() ?? null,
    replies,
  };
}

function toCommentTree(rows: CommentRow[]): CommentDto[] {
  const byId = new Map<string, CommentDto>();
  const roots: CommentDto[] = [];
  // First pass: create DTOs
  for (const r of rows) byId.set(r.id, toCommentDto(r, []));
  // Second pass: attach children
  for (const r of rows) {
    const dto = byId.get(r.id)!;
    if (r.parentId && byId.has(r.parentId)) {
      byId.get(r.parentId)!.replies.push(dto);
    } else {
      roots.push(dto);
    }
  }
  return roots;
}

function findInTree(tree: CommentDto[], id: string): CommentDto | null {
  for (const c of tree) {
    if (c.id === id) return c;
    const inChild = findInTree(c.replies, id);
    if (inChild) return inChild;
  }
  return null;
}
