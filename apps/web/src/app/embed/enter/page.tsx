import { Suspense } from "react";
import { EmbedEnterClient } from "./embed-enter-client";

/**
 * Auth handoff landing page for the mobile WebView shell.
 *
 * The RN app opens `/embed/enter?to=/note/xxx#at=…&rt=…`. Tokens live
 * in the URL fragment (never sent to the server, so this route stays
 * public / uncached). The client component below hydrates the Supabase
 * session, then `router.replace`s into the target route with cookies
 * set — from that point on every focus surface renders as if the user
 * signed in through the browser.
 *
 * If the fragment is missing (e.g. someone hits this URL directly) the
 * client bounces to /login so we don't sit on a blank screen.
 */
export const dynamic = "force-dynamic";

export default function EmbedEnterPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-background text-muted-foreground flex h-screen w-screen items-center justify-center text-sm">
          Loading…
        </div>
      }
    >
      <EmbedEnterClient />
    </Suspense>
  );
}
