import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { generateId } from "@octofocus/shared";
import { visibilityKind } from "./enums";
import { projects } from "./projects";
import { users } from "./users";

export const pages = pgTable(
  "pages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("pag")),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    /** See projects.createdByUserId — same rationale. */
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    document: jsonb("document").notNull(),
    contentMd: text("content_md").default("").notNull(),
    publicSlug: text("public_slug").unique(),
    visibility: visibilityKind("visibility").default("private").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    lastPublishedAt: timestamp("last_published_at", { withTimezone: true }),
    settings: jsonb("settings").default(sql`'{}'::jsonb`).notNull(),
    /**
     * Cached aggregates for the published reader. Kept in sync by the
     * engagement service on write; a periodic reconciliation job can
     * re-derive them from the source-of-truth tables if drift is
     * ever observed. Cheap read → no COUNT(*) on every page load.
     *
     * `applauseCount` is the NET (upvotes − downvotes) retained for
     * back-compat with pre-split UIs. `upvoteCount` and `downvoteCount`
     * are the split totals the redesign renders under the ▲ / ▼ arrows.
     */
    applauseCount: integer("applause_count").default(0).notNull(),
    upvoteCount: integer("upvote_count").default(0).notNull(),
    downvoteCount: integer("downvote_count").default(0).notNull(),
    highlightCount: integer("highlight_count").default(0).notNull(),
    commentCount: integer("comment_count").default(0).notNull(),
    viewCount: integer("view_count").default(0).notNull(),
    /**
     * Publish-time toggles set from the Share popover. Reader hides the
     * relevant left-rail affordance and drops the corresponding write
     * endpoint (server also enforces). Default = everything on.
     */
    commentsEnabled: boolean("comments_enabled").default(true).notNull(),
    applauseEnabled: boolean("applause_enabled").default(true).notNull(),
    highlightsEnabled: boolean("highlights_enabled").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    projectIdx: index("pages_project_id_idx").on(table.projectId),
    publicSlugIdx: index("pages_public_slug_idx").on(table.publicSlug),
    createdByIdx: index("pages_created_by_user_id_idx").on(table.createdByUserId),
    // 1:1 — at most one non-deleted page per project.
    onePerProject: uniqueIndex("pages_one_per_project_idx")
      .on(table.projectId)
      .where(sql`deleted_at IS NULL`),
  }),
);

export const pageBlocks = pgTable(
  "page_blocks",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("blk")),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    content: jsonb("content").notNull(),
    position: integer("position").notNull(),
    parentBlockId: text("parent_block_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    pagePositionIdx: index("page_blocks_page_id_position_idx").on(table.pageId, table.position),
    parentIdx: index("page_blocks_parent_block_id_idx").on(table.parentBlockId),
  }),
);
