import type { WorkspaceMeetingSummary } from "../types";

export interface MeetingsStats {
  total: number;
  withAudio: number;
  createdLast7d: number;
  totalDurationSec: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function deriveMeetingsStats(
  rows: WorkspaceMeetingSummary[],
  now: number = Date.now(),
): MeetingsStats {
  let withAudio = 0;
  let createdLast7d = 0;
  let totalDurationSec = 0;

  for (const r of rows) {
    if (r.hasAudio) withAudio += 1;
    if (r.audioDurationSec) totalDurationSec += r.audioDurationSec;
    if (now - new Date(r.createdAt).getTime() < SEVEN_DAYS_MS) createdLast7d += 1;
  }

  return {
    total: rows.length,
    withAudio,
    createdLast7d,
    totalDurationSec,
  };
}
