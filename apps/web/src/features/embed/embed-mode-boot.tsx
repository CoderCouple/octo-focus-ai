"use client";

import { useEffect } from "react";
import { markMobileEmbed } from "./use-embed-mode";

/**
 * Mounted once from the root layout. On first load, sniff for the
 * `?embed=mobile` marker the RN WebView appends after the auth
 * handoff. If found, persist it via `markMobileEmbed()` so the flag
 * survives subsequent in-app navigations (link clicks, router.push,
 * etc.) that drop the query string.
 *
 * Also detects the RN bridge (`window.ReactNativeWebView`) as a
 * belt-and-braces signal — some navigations bypass our handoff (e.g.
 * a hard reload) and we still want to treat those as embed mode.
 */
export function EmbedModeBoot() {
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const bridge = (window as unknown as { ReactNativeWebView?: unknown })
        .ReactNativeWebView;
      if (sp.get("embed") === "mobile" || typeof bridge === "object") {
        markMobileEmbed();
      }
    } catch {
      /* ignore */
    }
  }, []);

  return null;
}
