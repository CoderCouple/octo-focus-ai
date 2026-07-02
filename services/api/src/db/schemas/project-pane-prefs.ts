import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { projects } from "./projects";
import { users } from "./users";

/**
 * Per-user, per-project pane preference for the project split view.
 * Stores which right-pane the user last picked (notes-only, canvas,
 * composer, or split). Missing row → the split view falls back to its
 * heuristic (both if page+canvas exist, else whichever is present).
 *
 * Composite PK on (userId, projectId): one row per (user, project),
 * upserted by the pane toggle.
 */
export const projectPanePrefs = pgTable(
  "project_pane_prefs",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    pane: text("pane").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.projectId] }),
  }),
);
