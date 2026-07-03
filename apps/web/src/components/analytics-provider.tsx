"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  capturePageview,
  identify,
  initPostHog,
  resetIdentity,
} from "@/lib/analytics/posthog";

/**
 * Mounts once at the root. Initializes PostHog on first client render,
 * captures a $pageview event on every Next.js App Router client-side
 * navigation, and identifies / resets the PostHog user based on the
 * Supabase auth session.
 */
export function AnalyticsProvider() {
  const pathname = usePathname();
  const search = useSearchParams();

  useEffect(() => {
    initPostHog();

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
      } else if (event === "SIGNED_OUT") {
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
  }, [pathname, search]);

  return null;
}
