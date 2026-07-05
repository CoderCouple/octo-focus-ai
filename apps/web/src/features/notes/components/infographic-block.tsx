"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { Image as ImageIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getTransformationClientApi } from "@/features/transformer/api/transformer-client-api";
import type { InfographicOutput } from "@/features/transformer/types";

const PLACEHOLDER: InfographicOutput = {
  title: "Infographic",
  dsl: `infographic list-row-horizontal-icon-arrow\ndata\n  title Placeholder\n  items\n    - label Replace via Transformer\n      icon sparkles`,
};

export const infographicBlockConfig = {
  type: "infographic" as const,
  propSchema: {
    transformationId: { default: "" },
    snapshot: { default: "" },
    title: { default: "" },
  },
  content: "none" as const,
};

function parseSnapshot(raw: string): InfographicOutput {
  if (!raw) return PLACEHOLDER;
  try {
    const parsed = JSON.parse(raw) as InfographicOutput;
    if (parsed && (typeof parsed.dsl === "string" || typeof parsed.svg === "string")) {
      return parsed;
    }
  } catch {
    // fall through
  }
  return PLACEHOLDER;
}

/**
 * Legacy SVG sanitizer. Only used on rows created before we switched
 * to the AntV Infographic DSL — new rows go through the library which
 * owns rendering and doesn't emit inline SVG from the LLM.
 */
function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "")
    .replace(/\sxlink:href\s*=\s*"[^"]*"/gi, "")
    .replace(/javascript:/gi, "");
}

export const InfographicBlock = createReactBlockSpec(infographicBlockConfig, {
  toExternalHTML: ({ block }) => {
    const data = parseSnapshot(block.props.snapshot as string);
    if (data.dsl) {
      return (
        <pre>
          <code className="language-infographic">{data.dsl}</code>
        </pre>
      );
    }
    return <div dangerouslySetInnerHTML={{ __html: sanitizeSvg(data.svg ?? "") }} />;
  },
  render: ({ block, editor }) => {
    const transformationId = (block.props.transformationId as string) || "";
    const snapshot = (block.props.snapshot as string) || "";
    const title = (block.props.title as string) || "";
    const [data, setData] = useState<InfographicOutput>(() => parseSnapshot(snapshot));

    useEffect(() => {
      // Public / read-only views can't hit the authed /transformations
      // endpoint (403). They render off the embedded `snapshot` only.
      if (!transformationId || !editor.isEditable) return;
      let alive = true;
      void getTransformationClientApi(transformationId)
        .then((row) => {
          if (!alive) return;
          const next = row.output as InfographicOutput;
          if (!next || (typeof next.dsl !== "string" && typeof next.svg !== "string")) return;
          setData(next);
          const nextSnapshot = JSON.stringify(next);
          if (nextSnapshot !== snapshot) {
            editor.updateBlock(block, {
              props: {
                snapshot: nextSnapshot,
                title: next.title || row.title || title,
              },
            });
          }
        })
        .catch(() => {
          // Non-fatal — fall back to the embedded snapshot we already
          // rendered on mount. Common when a shared user isn't a
          // member of the transformation's workspace.
        });
      return () => {
        alive = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transformationId]);

    return (
      <div className="bg-card group relative w-full max-w-full overflow-hidden rounded-xl border">
        <header className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium">
          <ImageIcon className="size-4" />
          <span>{data.title || title || "Infographic"}</span>
        </header>
        {data.dsl ? (
          <AntvInfographicRender dsl={data.dsl} />
        ) : (
          <div
            className="bg-background flex items-center justify-center overflow-hidden p-4 [&_svg]:h-auto [&_svg]:max-h-[600px] [&_svg]:w-full [&_svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: sanitizeSvg(data.svg ?? "") }}
          />
        )}
        {data.caption ? (
          <p className="text-muted-foreground border-t px-3 py-2 text-xs">
            {data.caption}
          </p>
        ) : null}
      </div>
    );
  },
});

/**
 * @antv/infographic hard-codes an icon-lookup URL to a Chinese CDN
 * (weavefox.cn) that's unreachable from many networks and leaks the
 * viewer's IP to a third party. The library has no config override —
 * see node_modules/@antv/infographic/esm/constants/service.js.
 *
 * We install a scoped fetch shim on first mount that intercepts that
 * exact hostname and returns a synthetic empty-result response. The
 * library sees `{ success: true, data: [] }`, gracefully renders
 * without the icon, and no network hit reaches the CN endpoint.
 *
 * All other fetches (image loading, remote resources) pass through
 * unmodified — the hostname check is exact.
 */
const ICON_SHIM_FLAG = "__octoInfographicIconShim";
const WEAVEFOX_ORIGIN = "https://www.weavefox.cn/";
const EMPTY_ICON_RESPONSE_BODY = JSON.stringify({ success: true, data: [] });

function installIconShimOnce() {
  if (typeof window === "undefined") return;
  const w = window as Window & { [ICON_SHIM_FLAG]?: true };
  if (w[ICON_SHIM_FLAG]) return;
  w[ICON_SHIM_FLAG] = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = function shimmedFetch(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input?.url ?? "";
    if (url.startsWith(WEAVEFOX_ORIGIN)) {
      return Promise.resolve(
        new Response(EMPTY_ICON_RESPONSE_BODY, {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
    }
    return originalFetch(input, init);
  };
}

/**
 * Renders an AntV Infographic DSL into the container. Loads the
 * runtime lazily — the library pulls in d3 + culori + roughjs + etc,
 * and we only need it when a block is actually mounted.
 */
function AntvInfographicRender({ dsl }: { dsl: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current || !dsl) return;
    installIconShimOnce();
    let disposed = false;
    let instance: { destroy: () => void } | null = null;

    void import("@antv/infographic").then(({ Infographic }) => {
      if (disposed || !ref.current) return;
      try {
        const inst = new Infographic({
          container: ref.current,
          width: "100%",
          height: "100%",
        });
        inst.render(dsl);
        instance = inst as { destroy: () => void };
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to render infographic");
      }
    });

    return () => {
      disposed = true;
      instance?.destroy();
    };
  }, [dsl]);

  return (
    <div
      className="bg-background relative overflow-auto"
      style={{ minHeight: 520, maxHeight: 900 }}
    >
      <div ref={ref} className="min-h-full w-full" />
      {err ? (
        <p className="text-destructive absolute bottom-2 left-2 text-xs">{err}</p>
      ) : null}
    </div>
  );
}
