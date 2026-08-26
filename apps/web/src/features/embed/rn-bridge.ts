/**
 * Thin `postMessage` helper for the mobile WebView shell. When the app
 * is running inside `react-native-webview` the global
 * `window.ReactNativeWebView.postMessage` is defined; on the regular
 * web this is a no-op so call sites can fire freely without gating.
 *
 * Messages are always JSON-stringified `{ type, payload }` so the RN
 * side can route by type without ambiguity.
 */
type BridgePayload = Record<string, unknown> | undefined;

interface RnBridge {
  postMessage(message: string): void;
}

function getBridge(): RnBridge | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { ReactNativeWebView?: RnBridge };
  return w.ReactNativeWebView && typeof w.ReactNativeWebView.postMessage === "function"
    ? w.ReactNativeWebView
    : null;
}

export function postToRn(type: string, payload?: BridgePayload) {
  const bridge = getBridge();
  if (!bridge) return;
  try {
    bridge.postMessage(JSON.stringify({ type, payload: payload ?? {} }));
  } catch {
    /* ignore — bridge may reject non-serializable payloads */
  }
}
