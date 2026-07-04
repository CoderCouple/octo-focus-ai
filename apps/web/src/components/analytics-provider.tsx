"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { EVENTS } from "@/lib/analytics/events";
import { resolvePageName } from "@/lib/analytics/page-names";
import {
  capturePageview,
  identify,
  initPostHog,
  registerSuperProperties,
  resetIdentity,
  track,
} from "@/lib/analytics/posthog";

/** Runs inside Electron shell? Detected via UA + `window.electron` shim. */
function detectIsDesktop(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("electron") || ua.includes("octofocus-desktop")) return true;
  return typeof (window as unknown as { electron?: unknown }).electron !== "undefined";
}

/**
 * Mounts once at the root. Initializes PostHog on first client render,
 * captures a $pageview event on every Next.js App Router client-side
 * navigation, identifies / resets the PostHog user based on the
 * Supabase auth session, and fires auth funnel events on sign-in /
 * sign-out.
 */
export function AnalyticsProvider() {
  const pathname = usePathname();
  const search = useSearchParams();

  useEffect(() => {
    initPostHog();
    // Stable super-properties attached to every event.
    registerSuperProperties({ is_desktop: detectIsDesktop() });

    const supabase = createSupabaseBrowserClient();

    // Identify the currently-signed-in user on first mount.
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        identify(data.user.id, {
          email: data.user.email,
          name: (data.user.user_metadata?.full_name as string | undefined) ?? undefined,
        });
      }
    });

    // Track auth state changes across the session.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        identify(session.user.id, {
          email: session.user.email,
          name:
            (session.user.user_metadata?.full_name as string | undefined) ?? undefined,
        });
        // Fire login vs signup based on account age. Supabase issues
        // SIGNED_IN for every session start (magic-link click, OAuth
        // return, tab refresh), so we use a 5-minute grace window
        // after user creation as the signup signal.
        const createdAt = session.user.created_at
          ? new Date(session.user.created_at).getTime()
          : 0;
        const isNew = createdAt > 0 && Date.now() - createdAt < 5 * 60 * 1000;
        track(isNew ? EVENTS.AUTH_SIGNUP_SUCCESS : EVENTS.AUTH_LOGIN_SUCCESS, {
          user_id: session.user.id,
        });
      } else if (event === "SIGNED_OUT") {
        track(EVENTS.AUTH_LOGOUT);
        resetIdentity();
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!pathname) return;
    const qs = search ? search.toString() : "";
    capturePageview(pathname, qs ? `?${qs}` : "");
    // Semantic page.view alongside $pageview so dashboards can filter
    // by canonical surface name (landing, workspace.notes, focus.canvas…)
    // without regexing volatile ids out of pathnames.
    track(EVENTS.PAGE_VIEW, {
      page: resolvePageName(pathname),
      path: pathname,
      ...(qs ? { search: qs } : {}),
    });
  }, [pathname, search]);

  return null;
}
