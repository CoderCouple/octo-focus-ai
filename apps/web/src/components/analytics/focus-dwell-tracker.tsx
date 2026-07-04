"use client";

import { useEffect } from "react";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";

interface Props {
  /** Resource surface being focused. */
  resource: "note" | "canvas" | "composer" | "transformer" | "project";
  /** id of the resource under focus. */
  resourceId: string;
}

/**
 * Fires `focus.enter` on mount and `focus.exit` on unmount / tab hide
 * with elapsed dwell in ms. Mounted per focus route (see
 * apps/web/src/app/(focus)/...). Kept generic so all five focus
 * routes share the same emission surface.
 */
export function FocusDwellTracker({ resource, resourceId }: Props) {
  useEffect(() => {
    const mountedAt = Date.now();
    track(EVENTS.FOCUS_ENTER, { resource, resource_id: resourceId });

    const flush = () => {
      track(EVENTS.FOCUS_EXIT, {
        resource,
        resource_id: resourceId,
        dwell_ms: Date.now() - mountedAt,
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [resource, resourceId]);

  return null;
}
