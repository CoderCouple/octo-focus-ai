"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics/posthog";

interface Props {
  event: string;
  eventProps?: Record<string, unknown>;
  /** Intersection ratio required before firing. Defaults to 0.4. */
  threshold?: number;
  children: React.ReactNode;
  className?: string;
}

/**
 * Wraps children in a div with an IntersectionObserver that fires an
 * event exactly once, the first time the wrapped section is at least
 * `threshold` visible. Used for landing use-case sections and public
 * scroll-depth milestones.
 */
export function SectionViewTracker({
  event,
  eventProps,
  threshold = 0.4,
  children,
  className,
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    if (firedRef.current) return;
    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!firedRef.current && entry.isIntersecting && entry.intersectionRatio >= threshold) {
            firedRef.current = true;
            track(event, eventProps);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: [threshold] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [event, eventProps, threshold]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
