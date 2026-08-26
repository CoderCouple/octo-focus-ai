"use client";

import { useSyncExternalStore } from "react";

/**
 * Detects whether the current page is running inside the mobile
 * WebView shell. The RN app sends a `?embed=mobile` query the first
 * time it hands off; `EmbedModeBoot` promotes that to sessionStorage
 * so the flag survives in-WebView navigations that drop the query
 * (e.g. clicking a link inside the note editor).
 *
 * Uses `useSyncExternalStore` so components render consistently with
 * SSR (initial value `false`) then re-render once the boot effect
 * flips the flag. No hydration warning even though the value differs
 * between server and client.
 */

const KEY = "octo:embed-mode";

let subscribers = new Set<() => void>();

export function markMobileEmbed() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, "mobile");
    document.documentElement.dataset.embed = "mobile";
  } catch {
    // best-effort; private windows / disabled storage still get the
    // dataset attribute below
    document.documentElement.dataset.embed = "mobile";
  }
  for (const s of subscribers) s();
}

function readClient(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.sessionStorage.getItem(KEY) === "mobile") return true;
  } catch {
    /* ignore */
  }
  return document.documentElement.dataset.embed === "mobile";
}

function subscribe(cb: () => void) {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
}

export function useIsMobileEmbed(): boolean {
  return useSyncExternalStore(
    subscribe,
    readClient,
    () => false, // SSR always renders as non-embed to avoid hydration mismatch
  );
}
