import { index, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "./users";

/**
 * (follower → followee) directed edge. Follower gets notified of new
 * published notes from followee. Primary key covers uniqueness; the
 * followee index accelerates "who follows me" reads on profile pages.
 */
export const userFollows = pgTable(
  "user_follows",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followeeId: text("followee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.followerId, table.followeeId] }),
    followeeIdx: index("user_follows_followee_idx").on(table.followeeId),
    // Guard against self-follows at the DB level.
    notSelf: index("user_follows_not_self_chk").on(
      sql`${table.followerId}, ${table.followeeId}`,
    ),
  }),
);
