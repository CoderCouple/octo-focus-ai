"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

/**
 * Reads Supabase tokens from the URL fragment, hands them to
 * `@supabase/ssr`'s browser client (which persists them as cookies
 * the server layouts can read), then `router.replace`s into the
 * originally-requested `to` path with `?embed=mobile` appended so the
 * target page can optionally tweak its layout for the WebView shell.
 *
 * The fragment is scrubbed via `history.replaceState` before the
 * navigation so the tokens never appear in the WebView back-stack or
 * the target page's URL bar.
 */
export function EmbedEnterClient() {
  const router = useRouter();
  const search = useSearchParams();
  const [message, setMessage] = useState("Signing you in…");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const to = search.get("to") || "/";
      const fragment = typeof window !== "undefined" ? window.location.hash : "";
      const params = new URLSearchParams(fragment.replace(/^#/, ""));
      const accessToken = params.get("at");
      const refreshToken = params.get("rt");

      if (!accessToken || !refreshToken) {
        // Direct hit without a fragment — nothing to hydrate. Send the
        // user to sign in so they don't sit on a spinner forever.
        router.replace("/login");
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (cancelled) return;

      if (error) {
        setMessage("Session expired. Reopen from the app.");
        return;
      }

      // Wipe the fragment before we navigate so the tokens don't leak
      // into the target route's URL / history stack.
      try {
        window.history.replaceState(null, "", `/embed/enter?to=${encodeURIComponent(to)}`);
      } catch {
        // ignore — best-effort scrub
      }

      const separator = to.includes("?") ? "&" : "?";
      router.replace(`${to}${separator}embed=mobile`);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [router, search]);

  return (
    <div className="bg-background text-muted-foreground flex h-screen w-screen items-center justify-center text-sm">
      {message}
    </div>
  );
}
