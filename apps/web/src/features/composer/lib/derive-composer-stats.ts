import type { WorkspaceCompositionSummary } from "../types";

export interface ComposerStats {
  total: number;
  active7d: number;
  createdLast7d: number;
  messagesTotal: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function deriveComposerStats(
  rows: WorkspaceCompositionSummary[],
  now: number = Date.now(),
): ComposerStats {
  let active7d = 0;
  let createdLast7d = 0;
  let messagesTotal = 0;

  for (const r of rows) {
    if (now - new Date(r.updatedAt).getTime() < SEVEN_DAYS_MS) active7d += 1;
    if (now - new Date(r.createdAt).getTime() < SEVEN_DAYS_MS) createdLast7d += 1;
    messagesTotal += r.messageCount;
  }

  return { total: rows.length, active7d, createdLast7d, messagesTotal };
}
