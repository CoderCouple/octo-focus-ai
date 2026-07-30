import { Inject, Injectable } from "@nestjs/common";
import { and, count, eq, sql } from "drizzle-orm";
import { userFollows } from "../schemas/user-follows";
import { users } from "../schemas/users";
import { pages } from "../schemas/pages";
import { Database, DRIZZLE } from "../database.module";

@Injectable()
export class FollowsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async isFollowing(followerId: string, followeeId: string): Promise<boolean> {
    const rows = await this.db
      .select({ f: sql<number>`1` })
      .from(userFollows)
      .where(
        and(eq(userFollows.followerId, followerId), eq(userFollows.followeeId, followeeId)),
      )
      .limit(1);
    return rows.length > 0;
  }

  async follow(followerId: string, followeeId: string): Promise<void> {
    // Idempotent — primary key on (follower_id, followee_id) makes ON CONFLICT natural.
    await this.db
      .insert(userFollows)
      .values({ followerId, followeeId })
      .onConflictDoNothing();
  }

  async unfollow(followerId: string, followeeId: string): Promise<void> {
    await this.db
      .delete(userFollows)
      .where(
        and(eq(userFollows.followerId, followerId), eq(userFollows.followeeId, followeeId)),
      );
  }

  async counts(userId: string): Promise<{ followers: number; following: number }> {
    const [followers] = await this.db
      .select({ n: count() })
      .from(userFollows)
      .where(eq(userFollows.followeeId, userId));
    const [following] = await this.db
      .select({ n: count() })
      .from(userFollows)
      .where(eq(userFollows.followerId, userId));
    return {
      followers: Number(followers?.n ?? 0),
      following: Number(following?.n ?? 0),
    };
  }

  async findUser(userId: string) {
    const rows = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    return rows[0] ?? null;
  }

  /** Latest N published pages authored by `userId`. */
  async recentPublishedPages(userId: string, limit: number) {
    return this.db
      .select({
        id: pages.id,
        title: pages.title,
        publicSlug: pages.publicSlug,
        publishedAt: pages.publishedAt,
      })
      .from(pages)
      .where(and(eq(pages.createdByUserId, userId), eq(pages.visibility, "public")))
      .orderBy(sql`${pages.publishedAt} desc nulls last`)
      .limit(limit);
  }
}
