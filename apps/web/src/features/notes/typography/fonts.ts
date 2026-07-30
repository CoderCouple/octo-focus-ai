/**
 * Reader typography — Google Fonts loaded via next/font so we get
 * self-hosted, subsetted, hash-stable delivery. Each loader exposes a
 * CSS variable; consumers layer the variable onto `--font-reader-family`
 * via useNoteTypography.
 *
 * Georgia isn't loaded — it's a system serif used as a zero-cost fallback.
 * All variable names live on the root <html> so the reader can toggle
 * families without re-mounting.
 */
import { Fraunces, Geist, Instrument_Serif, Inter } from "next/font/google";
import type { NotesFontFamily, NotesFontSize, NotesLineHeight } from "@octofocus/shared";

export const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
  weight: ["400"],
  style: ["normal", "italic"],
});

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

/** All variables to hoist onto <html> in the root layout. */
export const READER_FONT_VARIABLES = [
  fraunces.variable,
  instrumentSerif.variable,
  inter.variable,
  geist.variable,
].join(" ");

/**
 * Resolve a preset name to the CSS stack the reader assigns to
 * `--font-reader-family`. Falls back to the sans stack for unknown
 * values so a stale/bad preference never renders blank.
 */
export function fontFamilyStack(family: NotesFontFamily): string {
  switch (family) {
    case "fraunces":
      return `var(--font-fraunces), Fraunces, ui-serif, Georgia, serif`;
    case "instrument-serif":
      return `var(--font-instrument-serif), "Instrument Serif", ui-serif, Georgia, serif`;
    case "georgia":
      return `ui-serif, Georgia, Cambria, "Times New Roman", Times, serif`;
    case "geist":
      return `var(--font-geist), Geist, ui-sans-serif, system-ui, sans-serif`;
    case "inter":
    default:
      return `var(--font-inter), Inter, ui-sans-serif, system-ui, sans-serif`;
  }
}

/** Base font size in px per preset. Body copy uses this; headings scale from it. */
export function fontSizePx(size: NotesFontSize): number {
  switch (size) {
    case "sm":
      return 14;
    case "lg":
      return 18;
    case "xl":
      return 20;
    case "md":
    default:
      return 16;
  }
}

export function lineHeightRatio(lh: NotesLineHeight): number {
  switch (lh) {
    case "compact":
      return 1.5;
    case "relaxed":
      return 1.85;
    case "normal":
    default:
      return 1.7;
  }
}

/** Human labels for the picker UI. */
export const FONT_FAMILY_LABELS: Record<NotesFontFamily, string> = {
  fraunces: "Fraunces",
  "instrument-serif": "Instrument Serif",
  georgia: "Georgia",
  inter: "Inter",
  geist: "Geist",
};

export const FONT_SIZE_LABELS: Record<NotesFontSize, string> = {
  sm: "Small",
  md: "Medium",
  lg: "Large",
  xl: "Extra large",
};

export const LINE_HEIGHT_LABELS: Record<NotesLineHeight, string> = {
  compact: "Compact",
  normal: "Normal",
  relaxed: "Relaxed",
};
