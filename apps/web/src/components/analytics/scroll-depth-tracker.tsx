"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics/posthog";

const MILESTONES = [25, 50, 75, 100] as const;

interface Props {
  /** Ref of the scroll container. */
  containerRef: React.RefObject<HTMLElement | null>;
  event: string;
  eventProps?: Record<string, unknown>;
}

/**
 * Attaches a scroll listener that fires the given event at each of the
 * 25 / 50 / 75 / 100 % milestones — but only once per milestone. Use
 * for public read-only pages where "how far did they read" is a KPI.
 */
export function ScrollDepthTracker({ containerRef, event, eventProps }: Props) {
  const firedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const scrollable = el.scrollHeight - el.clientHeight;
      if (scrollable <= 0) return;
      const pct = Math.min(100, Math.round((el.scrollTop / scrollable) * 100));
      for (const m of MILESTONES) {
        if (pct >= m && !firedRef.current.has(m)) {
          firedRef.current.add(m);
          track(event, { ...eventProps, pct: m });
        }
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [containerRef, event, eventProps]);

  return null;
}
