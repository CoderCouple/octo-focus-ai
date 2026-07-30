/**
 * Adapter hook — reads the typography store and produces the inline
 * style object a container needs to apply the choice via CSS variables.
 * Consumers spread this onto a wrapper element:
 *
 *   const { style } = useNoteTypography();
 *   return <article style={style}>...</article>;
 *
 * Then descendants pick up the family / size / line-height via `font:
 * var(--font-reader-family) …` etc.
 */
"use client";

import { useMemo } from "react";
import type { CSSProperties } from "react";
import {
  fontFamilyStack,
  fontSizePx,
  lineHeightRatio,
} from "./fonts";
import { useTypographyStore, type NoteTypography } from "./typography-store";

export interface NoteTypographyResolved extends NoteTypography {
  style: CSSProperties;
}

export function useNoteTypography(): NoteTypographyResolved {
  const family = useTypographyStore((s) => s.family);
  const size = useTypographyStore((s) => s.size);
  const lineHeight = useTypographyStore((s) => s.lineHeight);

  const style = useMemo<CSSProperties>(
    () => ({
      // These custom properties are consumed by the published/edit layout
      // and by BlockNote-adjacent markup. Declared here so anything nested
      // inside the article inherits automatically.
      ["--font-reader-family" as string]: fontFamilyStack(family),
      ["--font-reader-size" as string]: `${fontSizePx(size)}px`,
      ["--font-reader-line-height" as string]: String(lineHeightRatio(lineHeight)),
      fontFamily: `var(--font-reader-family)`,
      fontSize: `var(--font-reader-size)`,
      lineHeight: `var(--font-reader-line-height)`,
    }),
    [family, size, lineHeight],
  );

  return { family, size, lineHeight, style };
}
