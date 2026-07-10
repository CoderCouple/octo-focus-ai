import type { WorkspaceComponentSummary } from "../types";

export interface ComponentsStats {
  total: number;
  tsx: number;
  html: number;
  createdLast7d: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function deriveComponentsStats(
  rows: WorkspaceComponentSummary[],
  now: number = Date.now(),
): ComponentsStats {
  let tsx = 0;
  let html = 0;
  let createdLast7d = 0;

  for (const r of rows) {
    if (r.language === "tsx") tsx += 1;
    else if (r.language === "html") html += 1;
    if (now - new Date(r.createdAt).getTime() < SEVEN_DAYS_MS) createdLast7d += 1;
  }

  return { total: rows.length, tsx, html, createdLast7d };
}
