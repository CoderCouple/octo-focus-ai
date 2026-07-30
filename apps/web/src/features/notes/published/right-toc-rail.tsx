/**
 * Sticky "ON THIS PAGE" table of contents for the published note.
 * Scroll-spy is document-scoped (the article scrolls with the window
 * on the published surface, not inside its own container), so the
 * IntersectionObserver watches heading elements identified by
 * `data-id`.
 *
 * A heading is considered "active" when its top edge is within the
 * top 40% of the viewport. If nothing qualifies, the last heading
 * scrolled past keeps the active mark — otherwise the highlight
 * would flicker off during transitions between sections.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SectionEntry } from "../lib/derive-published-meta";
import { cn } from "@/lib/utils";

interface RightTocRailProps {
  sections: SectionEntry[];
  /** Copy the design shows below the TOC. Optional. */
  footnote?: string;
}

export function RightTocRail({ sections, footnote }: RightTocRailProps) {
  const [activeId, setActiveId] = useState<string | null>(sections[0]?.id ?? null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const ids = useMemo(() => sections.map((s) => s.id), [sections]);

  useEffect(() => {
    if (ids.length === 0) return;
    const els = ids
      .map((id) => document.querySelector<HTMLElement>(`[data-id="${id}"]`))
      .filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Any heading that's currently intersecting AND above the top-40%
        // trigger line becomes the active one; if multiple qualify, the
        // last one wins (deepest into the article).
        const candidates = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target as HTMLElement)
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        const winner = candidates[candidates.length - 1];
        if (winner) {
          const id = winner.getAttribute("data-id");
          if (id && id !== activeIdRef.current && ids.includes(id)) setActiveId(id);
        }
      },
      { rootMargin: "0px 0px -60% 0px", threshold: 0.01 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

  if (sections.length === 0) return null;

  return (
    <nav
      aria-label="Table of contents"
      className="text-muted-foreground sticky top-24 hidden max-h-[calc(100vh-8rem)] flex-col gap-3 overflow-hidden pl-6 lg:flex"
    >
      <div className="text-[10px] font-medium uppercase tracking-[0.12em]">On this page</div>
      <ul className="flex flex-col gap-2 border-l pl-3">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => {
                // Native #hash jumps leave a stale hash + no smooth scroll — do it ourselves.
                e.preventDefault();
                const el = document.querySelector<HTMLElement>(`[data-id="${s.id}"]`);
                if (!el) return;
                const top = el.getBoundingClientRect().top + window.scrollY - 96;
                window.scrollTo({ top, behavior: "smooth" });
                history.replaceState(null, "", `#${s.id}`);
              }}
              className={cn(
                "hover:text-foreground block text-xs leading-snug transition-colors",
                s.level === 1 && "font-medium",
                s.level === 2 && "pl-2",
                s.level === 3 && "pl-4",
                s.id === activeId && "text-foreground font-medium",
              )}
            >
              {s.text}
            </a>
          </li>
        ))}
      </ul>
      {footnote ? (
        <p className="text-muted-foreground/70 mt-4 max-w-[16rem] text-[11px] leading-relaxed">
          {footnote}
        </p>
      ) : null}
    </nav>
  );
}
