import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type {
  ShouldStartLoadRequest,
  WebViewErrorEvent,
} from "react-native-webview/lib/WebViewTypes";
import { useAuth } from "@/providers/auth-provider";
import { env } from "@/env";

/**
 * Hosts a web-app URL (notes editor, canvas, composer) inside a
 * WebView, handling the auth handoff so the WebView boots into an
 * authenticated session without the reader ever seeing a login screen.
 *
 * Auth flow (mirrors Notion's native-shell model):
 *   1. RN has the Supabase session in `expo-secure-store` via useAuth().
 *   2. We build a URL of the form
 *        `${WEB_URL}/embed/enter?to={target}#at={token}&rt={token}`
 *      — tokens live in the URL fragment so they never hit the server
 *      log and never enter Vercel's request logs.
 *   3. `/embed/enter` is a public client-side page that reads the
 *      fragment, calls `supabase.auth.setSession()` (which writes the
 *      @supabase/ssr cookies), then router.replaces to the target.
 *   4. The target focus route (already chromeless) renders normally.
 *
 * Out-of-origin links: any navigation that isn't on WEB_URL is opened
 * in the system browser so users don't get trapped in an in-app WebView
 * with no way out (App Store guideline compliance too).
 */
interface EmbeddedWebViewProps {
  /** Path on the web app to load, e.g. "/note/pg_123". */
  path: string;
  /**
   * Called when the WebView posts a `title` message — the editor
   * renamed the resource, and the RN nav bar should reflect the new
   * value. Silent no-op if the parent doesn't care.
   */
  onTitleChange?: (title: string) => void;
}

export function EmbeddedWebView({ path, onTitleChange }: EmbeddedWebViewProps) {
  const { session, loading: authLoading } = useAuth();
  const webRef = useRef<WebView>(null);
  const [webLoading, setWebLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const uri = useMemo(() => {
    if (!session) return null;
    const base = env.WEB_URL.replace(/\/+$/, "");
    const to = encodeURIComponent(path);
    // Fragment (#...) is never sent to the server. Safe channel for
    // short-lived access tokens. Refresh token also carried so the web
    // client can rotate its own session without a round-trip to RN.
    const at = encodeURIComponent(session.access_token);
    const rt = encodeURIComponent(session.refresh_token);
    return `${base}/embed/enter?to=${to}#at=${at}&rt=${rt}`;
  }, [session, path]);

  const originOrigin = useMemo(() => {
    try {
      return new URL(env.WEB_URL).origin;
    } catch {
      return env.WEB_URL;
    }
  }, []);

  const handleShouldStartLoad = useCallback(
    (req: ShouldStartLoadRequest) => {
      // Same-origin navigations (auth handoff → target route → sub-pages)
      // stay inside the WebView. Everything else opens externally so
      // users don't get trapped and we stay App Store compliant.
      if (req.url.startsWith(originOrigin) || req.url.startsWith("about:")) {
        return true;
      }
      void Linking.openURL(req.url).catch(() => undefined);
      return false;
    },
    [originOrigin],
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      // Web posts `{ type, payload }` JSON — anything else is dropped
      // so a stray console.log inside the WebView can't crash the
      // parser or spam our handlers.
      try {
        const parsed = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          payload?: { title?: string };
        };
        if (parsed.type === "title" && typeof parsed.payload?.title === "string") {
          onTitleChange?.(parsed.payload.title);
        }
      } catch {
        /* ignore */
      }
    },
    [onTitleChange],
  );

  const handleError = useCallback((event: WebViewErrorEvent) => {
    setError(event.nativeEvent.description || "Failed to load.");
  }, []);

  if (authLoading || !uri) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#fafafa" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Couldn't open editor</Text>
        <Text style={styles.errorBody}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webRef}
        source={{ uri }}
        // Same JS bundle on cold + warm launches so the auth handoff is
        // deterministic; cache re-use kicks in for static assets only.
        cacheEnabled
        // Editor surfaces use IME + scroll heavily — disable overscroll
        // so the WebView doesn't fight expo-router's own gestures.
        bounces={false}
        overScrollMode="never"
        // Notion / Vercel serve `viewport-fit=cover` — respect it so the
        // web app can lay itself out into the safe area if it wants to.
        contentInsetAdjustmentBehavior="never"
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        onMessage={handleMessage}
        onLoadEnd={() => setWebLoading(false)}
        onError={handleError}
        // The web app has its own error states — surface HTTP failures
        // to our error view too so a 500 doesn't render as blank.
        onHttpError={(e) => {
          if (e.nativeEvent.statusCode >= 500) {
            setError(`Server returned ${e.nativeEvent.statusCode}.`);
          }
        }}
        style={styles.web}
      />
      {webLoading ? (
        <View pointerEvents="none" style={styles.overlay}>
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  web: { flex: 1, backgroundColor: "#000" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#000",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },
  errorTitle: { color: "#fafafa", fontSize: 16, fontWeight: "500" },
  errorBody: { color: "#888", fontSize: 12, marginTop: 6, textAlign: "center" },
});
