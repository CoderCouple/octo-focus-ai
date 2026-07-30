/**
 * Reader-side write endpoints for a published note: upvote/downvote,
 * highlight, comment. All writes require Supabase auth. Reads mount the
 * optional guard so we can personalise the summary (currentUserVote)
 * for logged-in visitors without blocking anon.
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  CommentCreateSchema,
  CommentUpdateSchema,
  HighlightCreateSchema,
  PageVoteInputSchema,
  type Comment,
  type CommentCreate,
  type CommentUpdate,
  type Highlight,
  type HighlightCreate,
  type PageEngagementSummary,
  type PageVoteInput,
} from "@octofocus/shared";
import { z } from "zod";
import {
  OptionalSupabaseAuthGuard,
  type OptionalAuthRequest,
} from "../../../auth/optional-supabase-auth.guard";
import { SupabaseAuthGuard, type AuthenticatedRequest } from "../../../auth/supabase-auth.guard";
import { ZodValidationPipe } from "../../../common/zod-validation.pipe";
import { EngagementService } from "../../../service/engagement.service";

const IdParam = new ZodValidationPipe(z.string().min(1).max(64));

@Controller("pages/:id")
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  // ─── Summary ──────────────────────────────────────────────────────

  @Get("engagement")
  @UseGuards(OptionalSupabaseAuthGuard)
  summary(
    @Param("id", IdParam) id: string,
    @Req() req: OptionalAuthRequest,
  ): Promise<PageEngagementSummary> {
    return this.engagement.summary(id, req.user?.id);
  }

  // ─── Votes ────────────────────────────────────────────────────────

  @Post("vote")
  @UseGuards(SupabaseAuthGuard)
  vote(
    @Param("id", IdParam) id: string,
    @Body(new ZodValidationPipe(PageVoteInputSchema)) body: PageVoteInput,
    @Req() req: AuthenticatedRequest,
  ): Promise<PageEngagementSummary> {
    return this.engagement.vote(id, req.user.id, body.value);
  }

  @Delete("vote")
  @UseGuards(SupabaseAuthGuard)
  unvote(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<PageEngagementSummary> {
    return this.engagement.unvote(id, req.user.id);
  }

  // ─── Highlights ──────────────────────────────────────────────────

  @Get("highlights")
  listHighlights(@Param("id", IdParam) id: string): Promise<Highlight[]> {
    return this.engagement.listHighlights(id);
  }

  @Post("highlights")
  @UseGuards(SupabaseAuthGuard)
  createHighlight(
    @Param("id", IdParam) id: string,
    @Body(new ZodValidationPipe(HighlightCreateSchema)) body: HighlightCreate,
    @Req() req: AuthenticatedRequest,
  ): Promise<Highlight> {
    return this.engagement.createHighlight(id, req.user.id, body);
  }

  @Delete("highlights/:highlightId")
  @UseGuards(SupabaseAuthGuard)
  deleteHighlight(
    @Param("id", IdParam) id: string,
    @Param("highlightId", IdParam) highlightId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.engagement.deleteHighlight(id, highlightId, req.user.id);
  }

  // ─── Comments ────────────────────────────────────────────────────

  @Get("comments")
  listComments(@Param("id", IdParam) id: string): Promise<Comment[]> {
    return this.engagement.listComments(id);
  }

  @Post("comments")
  @UseGuards(SupabaseAuthGuard)
  createComment(
    @Param("id", IdParam) id: string,
    @Body(new ZodValidationPipe(CommentCreateSchema)) body: CommentCreate,
    @Req() req: AuthenticatedRequest,
  ): Promise<Comment> {
    return this.engagement.createComment(id, req.user.id, body);
  }

  @Patch("comments/:commentId")
  @UseGuards(SupabaseAuthGuard)
  updateComment(
    @Param("id", IdParam) id: string,
    @Param("commentId", IdParam) commentId: string,
    @Body(new ZodValidationPipe(CommentUpdateSchema)) body: CommentUpdate,
    @Req() req: AuthenticatedRequest,
  ): Promise<Comment> {
    return this.engagement.updateComment(id, commentId, req.user.id, body);
  }

  @Delete("comments/:commentId")
  @UseGuards(SupabaseAuthGuard)
  deleteComment(
    @Param("id", IdParam) id: string,
    @Param("commentId", IdParam) commentId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.engagement.deleteComment(id, commentId, req.user.id);
  }
}
