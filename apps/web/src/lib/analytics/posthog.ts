/**
 * PostHog wrapper. Central place so callers can safely
 * `import { track } from "@/lib/analytics/posthog"` without needing
 * to know whether the SDK is loaded / initialized. When
 * NEXT_PUBLIC_POSTHOG_KEY is unset, everything no-ops.
 */
"use client";

import posthog from "posthog-js";
import { env } from "@/env/client";

let initialized = false;

export function initPostHog(): void {
  if (initialized) return;
  if (typeof window === "undefined") return;
  const key = env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  posthog.init(key, {
    api_host: env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
    // We control pageview capture via the PostHogPageview component
    // so it runs on Next.js App Router route changes (posthog-js's
    // default only fires on hard navigation).
    capture_pageview: false,
    capture_pageleave: true,
    // Automatically capture rageclicks + dead clicks + heatmap data
    // for standard button/link elements.
    autocapture: true,
    persistence: "localStorage+cookie",
    person_profiles: "identified_only",
    loaded: (ph) => {
      if (process.env.NODE_ENV === "development") ph.debug(false);
    },
  });
  initialized = true;
}

export function isEnabled(): boolean {
  return initialized && typeof window !== "undefined" && posthog.__loaded === true;
}

/**
 * Capture a semantic product event. Prefer this over calling
 * `posthog.capture` directly so tests and future analytics targets
 * (e.g. server-side mirror) can hook here.
 */
export function track(event: string, props?: Record<string, unknown>): void {
  if (!isEnabled()) return;
  posthog.capture(event, props);
}

export function identify(userId: string, traits?: Record<string, unknown>): void {
  if (!isEnabled()) return;
  posthog.identify(userId, traits);
}

/**
 * Register super properties (attached to every subsequent event).
 * Use for stable dimensions like `workspace_id`, `role`, `is_desktop`.
 */
export function registerSuperProperties(props: Record<string, unknown>): void {
  if (!isEnabled()) return;
  posthog.register(props);
}

/** Stitch an anonymous distinct_id to a signed-up user. */
export function alias(userId: string): void {
  if (!isEnabled()) return;
  posthog.alias(userId);
}

export function resetIdentity(): void {
  if (!isEnabled()) return;
  posthog.reset();
}

export function capturePageview(pathname: string, search?: string): void {
  if (!isEnabled()) return;
  const url = `${pathname}${search ?? ""}`;
  posthog.capture("$pageview", { $current_url: url });
}
