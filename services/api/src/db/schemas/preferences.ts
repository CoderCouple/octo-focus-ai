import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

export const userPreferences = pgTable("user_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /**
   * @deprecated Retained for back-compat with the old serif/sans boolean
   * toggle. New surfaces should read the more expressive
   * `notesFontFamily` / `notesFontSize` / `notesLineHeight` fields
   * below. The write path keeps `defaultNotesFont` in sync ("serif"
   * whenever `notesFontFamily` is a serif choice) so any older reader
   * still resolves the correct family.
   */
  defaultNotesFont: text("default_notes_font").default("sans").notNull(),
  /**
   * Named preset consumed by the reader typography picker. One of
   * "fraunces" | "instrument-serif" | "georgia" | "inter" | "geist".
   * Client maps the name → CSS variable / font stack.
   */
  notesFontFamily: text("notes_font_family").default("inter").notNull(),
  /** One of "sm" | "md" | "lg" | "xl". Reader picks the px scale. */
  notesFontSize: text("notes_font_size").default("md").notNull(),
  /** One of "compact" | "normal" | "relaxed". */
  notesLineHeight: text("notes_line_height").default("normal").notNull(),
  theme: text("theme").default("system").notNull(),
  sendNotificationEmails: boolean("send_notification_emails").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
