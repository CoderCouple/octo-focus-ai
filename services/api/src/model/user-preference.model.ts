import type { NotesFontFamily, NotesFontSize, NotesLineHeight } from "@octofocus/shared";
import type { userPreferences } from "../db/schemas/preferences";

export type NotesFont = "sans" | "serif" | "mono";
export type ThemeChoice = "system" | "light" | "dark";

export interface UserPreference {
  userId: string;
  defaultNotesFont: NotesFont;
  notesFontFamily: NotesFontFamily;
  notesFontSize: NotesFontSize;
  notesLineHeight: NotesLineHeight;
  theme: ThemeChoice;
  sendNotificationEmails: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toUserPreference(row: typeof userPreferences.$inferSelect): UserPreference {
  return {
    userId: row.userId,
    defaultNotesFont: row.defaultNotesFont as NotesFont,
    notesFontFamily: row.notesFontFamily as NotesFontFamily,
    notesFontSize: row.notesFontSize as NotesFontSize,
    notesLineHeight: row.notesLineHeight as NotesLineHeight,
    theme: row.theme as ThemeChoice,
    sendNotificationEmails: row.sendNotificationEmails,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
