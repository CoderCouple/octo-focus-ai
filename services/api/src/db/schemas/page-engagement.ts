import {
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { generateId } from "@octofocus/shared";
import { pages } from "./pages";
import { users } from "./users";

/**
 * One row per (page, user) — the user's current vote on a published page.
 * `value` is +1 (upvote / applause) or -1 (downvote). Delete the row to
 * unvote. Cached aggregate lives on `pages.applauseCount`, kept in sync by
 * the service layer (no DB triggers).
 */
export const pageVotes = pgTable(
  "page_votes",
  {
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    value: smallint("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    pk: uniqueIndex("page_votes_page_user_pk").on(table.pageId, table.userId),
    pageIdx: index("page_votes_page_id_idx").on(table.pageId),
  }),
);

/**
 * A public highlight anchored to a specific range inside a block of a
 * published note. Selection is stored as (blockId, startOffset, endOffset)
 * of the block's plain-text projection, plus the quoted string for
 * display + resilience against later content edits. Public by design —
 * per the "highlights are public and counted" copy in the design.
 */
export const pageHighlights = pgTable(
  "page_highlights",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("hlt")),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockId: text("block_id").notNull(),
    startOffset: integer("start_offset").notNull(),
    endOffset: integer("end_offset").notNull(),
    quote: text("quote").notNull(),
    /**
     * Named palette entry the reader chose when creating the highlight.
     * Client maps the name → CSS colour (see the highlight overlay). We
     * store the name, not the hex, so the palette can be re-themed
     * without a data migration. Defaults to "default" (subtle grey).
     */
    color: text("color").default("default").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    pageIdx: index("page_highlights_page_id_idx").on(table.pageId),
    userPageIdx: index("page_highlights_user_page_idx").on(table.userId, table.pageId),
  }),
);
