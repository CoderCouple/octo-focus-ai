"use client";

import { useEffect } from "react";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";

interface Props {
  /** Which public artifact kind is being viewed. */
  kind: "transformer" | "component" | "figure" | "share" | "note" | "canvas";
  /** Slug or id of the resource. Included as `resource_id`. */
  resourceId: string;
  /** Extra props forwarded to `public.view`. */
  extra?: Record<string, unknown>;
}

/**
 * Client-only tracker mounted at the top of every public / published
 * page. Fires:
 *   - `public.view` on mount with kind + resource_id + referrer_domain
 *   - `public.dwell` on unmount / beforeunload with elapsed ms bucket
 *
 * Kept as a separate component (not baked into AnalyticsProvider) so
 * public pages can pass the right kind/id without a URL parser.
 */
export function PublicViewTracker({ kind, resourceId, extra }: Props) {
  useEffect(() => {
    const mountedAt = Date.now();
    let referrerDomain: string | undefined;
    try {
      if (document.referrer) referrerDomain = new URL(document.referrer).hostname;
    } catch {
      // ignore bad referrer
    }

    track(EVENTS.PUBLIC_VIEW, {
      kind,
      resource_id: resourceId,
      ...(referrerDomain ? { referrer_domain: referrerDomain } : {}),
      ...extra,
    });

    const flushDwell = () => {
      const dwellMs = Date.now() - mountedAt;
      track(EVENTS.PUBLIC_DWELL, {
        kind,
        resource_id: resourceId,
        dwell_ms: dwellMs,
        dwell_bucket: bucketDwell(dwellMs),
      });
    };

    // Best-effort dwell — visibilitychange for tab close, unmount for SPA nav.
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushDwell();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      flushDwell();
    };
    // Intentionally not depending on `extra` — treat as mount-only snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, resourceId]);

  return null;
}

function bucketDwell(ms: number): string {
  if (ms < 5_000) return "0-5s";
  if (ms < 30_000) return "5-30s";
  if (ms < 120_000) return "30s-2m";
  if (ms < 600_000) return "2-10m";
  return "10m+";
}
