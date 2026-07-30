import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { Database, DRIZZLE } from "../database.module";
import { pageComments } from "../schemas/page-comments";
import { pageHighlights, pageVotes } from "../schemas/page-engagement";
import { pages } from "../schemas/pages";
import { users } from "../schemas/users";

export interface CommentRow {
  id: string;
  pageId: string;
  userId: string;
  parentId: string | null;
  body: string;
  anchorBlockId: string | null;
  anchorStartOffset: number | null;
  anchorEndOffset: number | null;
  anchorQuote: string | null;
  createdAt: Date;
  editedAt: Date | null;
  deletedAt: Date | null;
  authorName: string;
  authorAvatarUrl: string | null;
}

@Injectable()
export class EngagementRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // ─── Votes ──────────────────────────────────────────────────────────

  async findVote(pageId: string, userId: string) {
    const rows = await this.db
      .select()
      .from(pageVotes)
      .where(and(eq(pageVotes.pageId, pageId), eq(pageVotes.userId, userId)))
      .limit(1);
    return rows[0] ?? null;
  }

  async upsertVote(pageId: string, userId: string, value: 1 | -1) {
    await this.db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(pageVotes)
        .where(and(eq(pageVotes.pageId, pageId), eq(pageVotes.userId, userId)))
        .limit(1);
      const prev = existing[0];
      if (!prev) {
        await tx.insert(pageVotes).values({ pageId, userId, value });
        await tx
          .update(pages)
          .set({
            applauseCount: sql`${pages.applauseCount} + ${value}`,
            upvoteCount:
              value === 1 ? sql`${pages.upvoteCount} + 1` : sql`${pages.upvoteCount}`,
            downvoteCount:
              value === -1 ? sql`${pages.downvoteCount} + 1` : sql`${pages.downvoteCount}`,
          })
          .where(eq(pages.id, pageId));
        return;
      }
      if (prev.value === value) return; // no-op
      await tx
        .update(pageVotes)
        .set({ value, updatedAt: new Date() })
        .where(and(eq(pageVotes.pageId, pageId), eq(pageVotes.userId, userId)));
      // Flip: subtract 1 from prev bucket, add 1 to new bucket. Guard
      // the subtraction with greatest(x, 0) — pre-migration rows have
      // vote history in `page_votes` but 0 cached counters, so a naive
      // subtract can go negative until the backfill script has run.
      const delta = value - prev.value; // -1→+1 = +2, +1→-1 = -2
      await tx
        .update(pages)
        .set({
          applauseCount: sql`${pages.applauseCount} + ${delta}`,
          upvoteCount:
            prev.value === 1
              ? sql`greatest(${pages.upvoteCount} - 1, 0)`
              : sql`${pages.upvoteCount} + 1`,
          downvoteCount:
            prev.value === -1
              ? sql`greatest(${pages.downvoteCount} - 1, 0)`
              : sql`${pages.downvoteCount} + 1`,
        })
        .where(eq(pages.id, pageId));
    });
  }

  async deleteVote(pageId: string, userId: string) {
    await this.db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(pageVotes)
        .where(and(eq(pageVotes.pageId, pageId), eq(pageVotes.userId, userId)))
        .limit(1);
      const prev = existing[0];
      if (!prev) return;
      await tx
        .delete(pageVotes)
        .where(and(eq(pageVotes.pageId, pageId), eq(pageVotes.userId, userId)));
      await tx
        .update(pages)
        .set({
          applauseCount: sql`${pages.applauseCount} - ${prev.value}`,
          upvoteCount:
            prev.value === 1
              ? sql`greatest(${pages.upvoteCount} - 1, 0)`
              : sql`${pages.upvoteCount}`,
          downvoteCount:
            prev.value === -1
              ? sql`greatest(${pages.downvoteCount} - 1, 0)`
              : sql`${pages.downvoteCount}`,
        })
        .where(eq(pages.id, pageId));
    });
  }

  // ─── Highlights ─────────────────────────────────────────────────────

  async listHighlights(pageId: string) {
    return this.db
      .select()
      .from(pageHighlights)
      .where(eq(pageHighlights.pageId, pageId))
      .orderBy(asc(pageHighlights.createdAt));
  }

  async insertHighlight(input: {
    pageId: string;
    userId: string;
    blockId: string;
    startOffset: number;
    endOffset: number;
    quote: string;
    color: string;
  }) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.insert(pageHighlights).values(input).returning();
      await tx
        .update(pages)
        .set({ highlightCount: sql`${pages.highlightCount} + 1` })
        .where(eq(pages.id, input.pageId));
      return row;
    });
  }

  async findHighlight(id: string) {
    const rows = await this.db
      .select()
      .from(pageHighlights)
      .where(eq(pageHighlights.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async deleteHighlight(id: string, pageId: string) {
    await this.db.transaction(async (tx) => {
      await tx.delete(pageHighlights).where(eq(pageHighlights.id, id));
      await tx
        .update(pages)
        .set({ highlightCount: sql`${pages.highlightCount} - 1` })
        .where(eq(pages.id, pageId));
    });
  }

  // ─── Comments ───────────────────────────────────────────────────────

  async listComments(pageId: string): Promise<CommentRow[]> {
    return this.db
      .select({
        id: pageComments.id,
        pageId: pageComments.pageId,
        userId: pageComments.userId,
        parentId: pageComments.parentId,
        body: pageComments.body,
        anchorBlockId: pageComments.anchorBlockId,
        anchorStartOffset: pageComments.anchorStartOffset,
        anchorEndOffset: pageComments.anchorEndOffset,
        anchorQuote: pageComments.anchorQuote,
        createdAt: pageComments.createdAt,
        editedAt: pageComments.editedAt,
        deletedAt: pageComments.deletedAt,
        authorName: users.name,
        authorAvatarUrl: users.avatarUrl,
      })
      .from(pageComments)
      .innerJoin(users, eq(users.id, pageComments.userId))
      .where(and(eq(pageComments.pageId, pageId), isNull(pageComments.deletedAt)))
      .orderBy(asc(pageComments.createdAt));
  }

  async insertComment(input: {
    pageId: string;
    userId: string;
    parentId: string | null;
    body: string;
    anchor: {
      blockId: string;
      startOffset: number;
      endOffset: number;
      quote: string;
    } | null;
  }): Promise<CommentRow> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(pageComments)
        .values({
          pageId: input.pageId,
          userId: input.userId,
          parentId: input.parentId,
          body: input.body,
          anchorBlockId: input.anchor?.blockId ?? null,
          anchorStartOffset: input.anchor?.startOffset ?? null,
          anchorEndOffset: input.anchor?.endOffset ?? null,
          anchorQuote: input.anchor?.quote ?? null,
        })
        .returning();
      await tx
        .update(pages)
        .set({ commentCount: sql`${pages.commentCount} + 1` })
        .where(eq(pages.id, input.pageId));
      const userRows = await tx
        .select({ name: users.name, avatarUrl: users.avatarUrl })
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);
      const author = userRows[0];
      return {
        ...row,
        authorName: author?.name ?? "Anonymous",
        authorAvatarUrl: author?.avatarUrl ?? null,
      };
    });
  }

  async findComment(id: string) {
    const rows = await this.db
      .select()
      .from(pageComments)
      .where(eq(pageComments.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async updateComment(id: string, body: string) {
    const [row] = await this.db
      .update(pageComments)
      .set({ body, editedAt: new Date() })
      .where(eq(pageComments.id, id))
      .returning();
    return row;
  }

  async softDeleteComment(id: string, pageId: string) {
    await this.db.transaction(async (tx) => {
      await tx
        .update(pageComments)
        .set({ deletedAt: new Date() })
        .where(eq(pageComments.id, id));
      await tx
        .update(pages)
        .set({ commentCount: sql`greatest(${pages.commentCount} - 1, 0)` })
        .where(eq(pages.id, pageId));
    });
  }
}
