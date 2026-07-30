/**
 * Palette map for reader-created highlights. Names are stable and stored
 * on the row; hex/CSS lives here so we can retheme without a migration.
 * Kept subtle so serious long-form doesn't turn into a rainbow.
 */
import type { HighlightColor } from "@octofocus/shared";

export const HIGHLIGHT_COLORS: HighlightColor[] = [
  "default",
  "yellow",
  "green",
  "blue",
  "pink",
];

/** Background swatch shown in the palette + applied to the <mark>. */
export const HIGHLIGHT_BG: Record<HighlightColor, string> = {
  default: "rgba(120,120,120,0.20)",
  yellow: "rgba(250,204,21,0.35)",
  green: "rgba(74,222,128,0.30)",
  blue: "rgba(96,165,250,0.30)",
  pink: "rgba(244,114,182,0.30)",
};

/** Slightly darker border for the palette dot when selected. */
export const HIGHLIGHT_RING: Record<HighlightColor, string> = {
  default: "rgba(120,120,120,0.85)",
  yellow: "rgba(202,138,4,0.85)",
  green: "rgba(21,128,61,0.85)",
  blue: "rgba(29,78,216,0.85)",
  pink: "rgba(190,24,93,0.85)",
};

export const HIGHLIGHT_LABEL: Record<HighlightColor, string> = {
  default: "Grey",
  yellow: "Yellow",
  green: "Green",
  blue: "Blue",
  pink: "Pink",
};
