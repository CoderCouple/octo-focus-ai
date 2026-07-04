import type { Transformation } from "../types";

export interface TransformerStats {
  total: number;
  succeeded: number;
  running: number;
  failed: number;
  createdLast7d: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function deriveTransformerStats(
  rows: Transformation[],
  now: number = Date.now(),
): TransformerStats {
  let succeeded = 0;
  let running = 0;
  let failed = 0;
  let createdLast7d = 0;

  for (const r of rows) {
    if (r.status === "succeeded") succeeded += 1;
    else if (r.status === "running" || r.status === "pending") running += 1;
    else if (r.status === "failed") failed += 1;
    if (now - new Date(r.createdAt).getTime() < SEVEN_DAYS_MS) createdLast7d += 1;
  }

  return { total: rows.length, succeeded, running, failed, createdLast7d };
}
