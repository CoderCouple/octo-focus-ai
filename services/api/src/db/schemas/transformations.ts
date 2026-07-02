import { boolean, index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { generateId } from "@octofocus/shared";
import { visibilityKind } from "./enums";
import { projects } from "./projects";
import { users } from "./users";
import { workspaces } from "./workspaces";

/**
 * Reusable transformation prompt templates. Four system templates
 * (Quiz, Flashcards, Infographic, Mind Map) are seeded on service
 * boot with `workspace_id = NULL` — they're available to every
 * workspace. Workspace-scoped templates (user-defined) come later;
 * the column supports them now to avoid a second migration.
 *
 * `outputKind` pins the shape of `transformations.output` when this
 * template runs. Structured kinds use Anthropic tool-use; `markdown`
 * emits free-form text.
 */
export const transformationTemplates = pgTable(
  "transformation_templates",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("xtp")),
    workspaceId: text("workspace_id").references(() => workspaces.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    description: text("description").default("").notNull(),
    systemPrompt: text("system_prompt").notNull(),
    outputKind: text("output_kind").notNull(),
    isSystem: boolean("is_system").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("transformation_templates_workspace_id_idx").on(table.workspaceId),
  }),
);

/**
 * A single run of a template against a source. Rows are immutable
 * after `status` reaches a terminal state — re-running produces a new
 * row. Sources are ingested to markdown text at run time and stored on
 * the row (`sourceText`) so re-fetches / rebuilds don't hit external
 * services again.
 */
export const transformations = pgTable(
  "transformations",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => generateId("xfm")),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    /** Optional project attachment; matches meetings + components. */
    projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
    templateId: text("template_id")
      .notNull()
      .references(() => transformationTemplates.id, { onDelete: "restrict" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    /** Which shape `output` conforms to. Denormalized from the template
     * so a later template edit doesn't invalidate old rows. */
    outputKind: text("output_kind").notNull(),
    /** 'text' | 'url' | 'note' | 'canvas' | 'file' */
    sourceKind: text("source_kind").notNull(),
    sourceUrl: text("source_url"),
    /** Extracted text — the actual LLM input regardless of source. */
    sourceText: text("source_text").default("").notNull(),
    /** For `note`/`canvas` sources — the referenced resource id. */
    sourceRefId: text("source_ref_id"),
    sourceMeta: jsonb("source_meta").default(sql`'{}'::jsonb`).notNull(),
    output: jsonb("output").default(sql`'{}'::jsonb`).notNull(),
    /** 'pending' | 'running' | 'succeeded' | 'failed' */
    status: text("status").default("pending").notNull(),
    errorMessage: text("error_message"),
    publicSlug: text("public_slug").unique(),
    visibility: visibilityKind("visibility").default("private").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    lastPublishedAt: timestamp("last_published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    workspaceIdx: index("transformations_workspace_id_idx").on(table.workspaceId),
    projectIdx: index("transformations_project_id_idx").on(table.projectId),
    templateIdx: index("transformations_template_id_idx").on(table.templateId),
    createdByIdx: index("transformations_created_by_user_id_idx").on(table.createdByUserId),
    publicSlugIdx: index("transformations_public_slug_idx").on(table.publicSlug),
  }),
);
