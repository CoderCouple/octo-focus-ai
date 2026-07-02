import type { PaneLayout, PaneType, PanePrefValue } from "../api/pane-pref-api";

export type { PaneLayout, PaneType, PanePrefValue };

export const PANE_TYPES: readonly PaneType[] = [
  "notes",
  "canvas",
  "composer",
  "transformer",
  "meetings",
  "components",
] as const;

export function isPaneType(v: string): v is PaneType {
  return (PANE_TYPES as readonly string[]).includes(v);
}

export function isPaneLayout(v: string): v is PaneLayout {
  return v === "A" || v === "both" || v === "B";
}

/**
 * Parse the persisted `pane` string. Supports:
 *   - New pipe format: "<paneA>|<paneB>|<layout>"     — e.g. "notes|canvas|both"
 *   - Legacy tokens:   "notes" | "both" | "canvas" | "composer"
 *
 * Returns null if the string is unrecognised.
 */
export function parsePanePref(raw: string | null): PanePrefValue | null {
  if (!raw) return null;

  if (raw.includes("|")) {
    const parts = raw.split("|");
    if (parts.length !== 3) return null;
    const [a, b, layout] = parts;
    if (!a || !b || !layout) return null;
    if (!isPaneType(a) || !isPaneType(b) || !isPaneLayout(layout)) return null;
    return { paneA: a, paneB: b, layout };
  }

  // Legacy single tokens — map to the closest new-format equivalent.
  switch (raw) {
    case "notes":
      return { paneA: "notes", paneB: "canvas", layout: "A" };
    case "canvas":
      return { paneA: "notes", paneB: "canvas", layout: "B" };
    case "composer":
      return { paneA: "notes", paneB: "composer", layout: "B" };
    case "both":
      return { paneA: "notes", paneB: "canvas", layout: "both" };
    default:
      return null;
  }
}

export function serializePanePref(v: PanePrefValue): string {
  return `${v.paneA}|${v.paneB}|${v.layout}`;
}
