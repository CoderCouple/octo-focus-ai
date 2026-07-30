import { index, pgTable, text, timestamp, type AnyPgColumn } from "drizzle-orm/pg-core";
import { generateId } from "@octofocus/shared";
import { pages } from "./pages";
import { users } from "./users";

/**
 * A response to a published note. Flat by default, but each row can
 * point at a parent comment to support one-level nesting (matches
 * Medium's "responses to responses" pattern). Deletion is soft so a
 * reply doesn't orphan its own children.
 */
export const pageComments = pgTable(
  "page_comments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("cmt")),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /**
     * Self-reference for threading. Null = top-level response. Delete
     * behaviour is `set null` so deleting a parent doesn't cascade-nuke
     * every reply; instead, the reply is re-parented to the root and
     * we render a "[deleted]" placeholder for the missing parent.
     */
    parentId: text("parent_id").references((): AnyPgColumn => pageComments.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    pageIdx: index("page_comments_page_id_created_idx").on(table.pageId, table.createdAt),
    parentIdx: index("page_comments_parent_id_idx").on(table.parentId),
  }),
);
