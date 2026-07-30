/**
 * UI preferences for the signed-in user. One row per user, lazy-created on
 * first read so cold-start /me/preferences always returns a usable record.
 */
import { Injectable } from "@nestjs/common";
import type { UserPreferenceUpdate } from "../api/v1/request/preferences.request";
import { NotFound } from "../common/error/error-factory";
import { UserPreferencesRepository } from "../db/repository/user-preferences.repository";
import { toUserPreference, type UserPreference } from "../model/user-preference.model";

@Injectable()
export class PreferencesService {
  constructor(private readonly prefsRepo: UserPreferencesRepository) {}

  async getOrCreate(userId: string): Promise<UserPreference> {
    const existing = await this.prefsRepo.findByUserId(userId);
    if (existing) return toUserPreference(existing);
    await this.prefsRepo.createDefault(userId);
    const seeded = await this.prefsRepo.findByUserId(userId);
    if (!seeded) throw NotFound("Failed to bootstrap preferences.");
    return toUserPreference(seeded);
  }

  async update(userId: string, patch: UserPreferenceUpdate): Promise<UserPreference> {
    await this.getOrCreate(userId);
    // Keep the legacy sans/serif/mono field in sync with the richer
    // font-family choice so any older reader still resolves the correct
    // family (see the `@deprecated` block on the schema).
    const serifChoices = new Set(["fraunces", "instrument-serif", "georgia"]);
    const derivedLegacyFont =
      patch.notesFontFamily !== undefined
        ? serifChoices.has(patch.notesFontFamily)
          ? ("serif" as const)
          : ("sans" as const)
        : undefined;

    const row = await this.prefsRepo.updateByUserId(userId, {
      ...(patch.defaultNotesFont !== undefined
        ? { defaultNotesFont: patch.defaultNotesFont }
        : derivedLegacyFont !== undefined
          ? { defaultNotesFont: derivedLegacyFont }
          : {}),
      ...(patch.notesFontFamily !== undefined
        ? { notesFontFamily: patch.notesFontFamily }
        : {}),
      ...(patch.notesFontSize !== undefined ? { notesFontSize: patch.notesFontSize } : {}),
      ...(patch.notesLineHeight !== undefined ? { notesLineHeight: patch.notesLineHeight } : {}),
      ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
      ...(patch.sendNotificationEmails !== undefined
        ? { sendNotificationEmails: patch.sendNotificationEmails }
        : {}),
    });
    if (!row) throw NotFound("Preferences not found.");
    return toUserPreference(row);
  }
}
