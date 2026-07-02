/**
 * Browser-side Composer SSE consumer. Called directly from the
 * ComposerPane (client component). Not `server-only` — this is
 * intentionally in the client bundle. Mirrors `streamCodeToDiagramApi`
 * from the canvas feature.
 */
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { ComposerBlock, ComposerStreamEvent } from "../types";

export async function streamComposerApi(
  compositionId: string,
  userMessage: string,
  cb: {
    onBlock: (block: ComposerBlock) => void;
    onDone: () => void;
    onError: (message: string) => void;
  },
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers = new Headers({
    "content-type": "application/json",
    accept: "text/event-stream",
  });
  if (session) headers.set("authorization", `Bearer ${session.access_token}`);

  const res = await fetch(`${env.API_URL}/compositions/${compositionId}/stream`, {
    method: "POST",
    headers,
    body: JSON.stringify({ userMessage }),
  });
  if (!res.ok || !res.body) {
    cb.onError(`Stream failed (${res.status})`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n\n")) !== -1) {
      const frame = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const line = frame.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      const payload = line.slice("data: ".length);
      try {
        const parsed = JSON.parse(payload) as ComposerStreamEvent;
        if (parsed.type === "block") cb.onBlock(parsed.block);
        else if (parsed.type === "done") {
          cb.onDone();
          return;
        } else if (parsed.type === "error") {
          cb.onError(parsed.message);
          return;
        }
      } catch {
        // Skip malformed frames; the stream may continue.
      }
    }
  }
}
