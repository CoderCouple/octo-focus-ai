import { index, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { generateId } from "@octofocus/shared";
import { projects } from "./projects";
import { users } from "./users";

/**
 * A Composer thread scoped to a project. v1 is 1:1 with a project —
 * the pane inside the project split-view opens the sole non-deleted
 * composition for that project (get-or-create on first use).
 */
export const compositions = pgTable(
  "compositions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("cps")),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    projectIdx: index("compositions_project_id_idx").on(table.projectId),
    createdByIdx: index("compositions_created_by_user_id_idx").on(table.createdByUserId),
    onePerProject: uniqueIndex("compositions_one_per_project_idx")
      .on(table.projectId)
      .where(sql`deleted_at IS NULL`),
  }),
);

/**
 * Chat log for a composition. Assistant messages carry structured
 * block outputs in `content.blocks` (BlockNote-compatible JSON) so the
 * ComposerPane can rehydrate the card feed without asking the LLM to
 * regenerate. User messages just carry `content.text`.
 */
export const compositionMessages = pgTable(
  "composition_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("cmm")),
    compositionId: text("composition_id")
      .notNull()
      .references(() => compositions.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: jsonb("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    compositionCreatedIdx: index("composition_messages_composition_id_created_at_idx").on(
      table.compositionId,
      table.createdAt,
    ),
  }),
);
