import { Injectable } from "@nestjs/common";
import type { UserProfile } from "@octofocus/shared";
import { BadRequest, NotFound } from "../common/error/error-factory";
import { FollowsRepository } from "../db/repository/follows.repository";

export interface RecentPost {
  id: string;
  title: string;
  publicSlug: string | null;
  publishedAt: string | null;
}

@Injectable()
export class FollowsService {
  constructor(private readonly follows: FollowsRepository) {}

  async follow(followerId: string, followeeId: string): Promise<void> {
    if (followerId === followeeId) throw BadRequest("Cannot follow yourself.");
    const target = await this.follows.findUser(followeeId);
    if (!target) throw NotFound("User not found.");
    await this.follows.follow(followerId, followeeId);
  }

  async unfollow(followerId: string, followeeId: string): Promise<void> {
    await this.follows.unfollow(followerId, followeeId);
  }

  async profile(userId: string, viewerId?: string): Promise<UserProfile> {
    const user = await this.follows.findUser(userId);
    if (!user) throw NotFound("User not found.");
    const counts = await this.follows.counts(userId);
    const isFollowedByViewer =
      viewerId && viewerId !== userId ? await this.follows.isFollowing(viewerId, userId) : null;
    return {
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      // `bio` isn't in the users table yet; ships in a follow-up column add.
      bio: null,
      followerCount: counts.followers,
      followingCount: counts.following,
      isFollowedByViewer,
    };
  }

  async recentPosts(userId: string, limit = 5): Promise<RecentPost[]> {
    const rows = await this.follows.recentPublishedPages(userId, limit);
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      publicSlug: r.publicSlug,
      publishedAt: r.publishedAt?.toISOString() ?? null,
    }));
  }
}
