import { Controller, Delete, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import type { UserProfile } from "@octofocus/shared";
import { z } from "zod";
import {
  OptionalSupabaseAuthGuard,
  type OptionalAuthRequest,
} from "../../../auth/optional-supabase-auth.guard";
import { SupabaseAuthGuard, type AuthenticatedRequest } from "../../../auth/supabase-auth.guard";
import { ZodValidationPipe } from "../../../common/zod-validation.pipe";
import { FollowsService, type RecentPost } from "../../../service/follows.service";

const IdParam = new ZodValidationPipe(z.string().min(1).max(64));

@Controller("users/:id")
export class FollowsController {
  constructor(private readonly follows: FollowsService) {}

  @Get("profile")
  @UseGuards(OptionalSupabaseAuthGuard)
  profile(
    @Param("id", IdParam) id: string,
    @Req() req: OptionalAuthRequest,
  ): Promise<UserProfile> {
    return this.follows.profile(id, req.user?.id);
  }

  @Get("recent-posts")
  recentPosts(@Param("id", IdParam) id: string): Promise<RecentPost[]> {
    return this.follows.recentPosts(id);
  }

  @Post("follow")
  @UseGuards(SupabaseAuthGuard)
  async follow(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<UserProfile> {
    await this.follows.follow(req.user.id, id);
    return this.follows.profile(id, req.user.id);
  }

  @Delete("follow")
  @UseGuards(SupabaseAuthGuard)
  async unfollow(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<UserProfile> {
    await this.follows.unfollow(req.user.id, id);
    return this.follows.profile(id, req.user.id);
  }
}
