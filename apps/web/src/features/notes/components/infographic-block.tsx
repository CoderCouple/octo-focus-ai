"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { Image as ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { getTransformationClientApi } from "@/features/transformer/api/transformer-client-api";
import type { InfographicOutput } from "@/features/transformer/types";

const PLACEHOLDER: InfographicOutput = {
  title: "Infographic",
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><text x="400" y="300" text-anchor="middle" font-family="system-ui" font-size="24" fill="currentColor">Placeholder — replace via the Transformer.</text></svg>`,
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
    if (parsed && typeof parsed.svg === "string") return parsed;
  } catch {
    // fall through
  }
  return PLACEHOLDER;
}

/**
 * Regex-based SVG sanitizer. The server already sanitizes on write,
 * but we re-scrub on read too — cheap and defense-in-depth for
 * snapshots that predate the server-side scrub.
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
    return <div dangerouslySetInnerHTML={{ __html: sanitizeSvg(data.svg) }} />;
  },
  render: ({ block, editor }) => {
    const transformationId = (block.props.transformationId as string) || "";
    const snapshot = (block.props.snapshot as string) || "";
    const title = (block.props.title as string) || "";
    const [data, setData] = useState<InfographicOutput>(() => parseSnapshot(snapshot));

    useEffect(() => {
      if (!transformationId) return;
      let alive = true;
      void getTransformationClientApi(transformationId).then((row) => {
        if (!alive) return;
        const next = row.output as InfographicOutput;
        if (!next || typeof next.svg !== "string") return;
        setData(next);
        if (editor.isEditable) {
          const nextSnapshot = JSON.stringify(next);
          if (nextSnapshot !== snapshot) {
            editor.updateBlock(block, {
              props: {
                snapshot: nextSnapshot,
                title: next.title || row.title || title,
              },
            });
          }
        }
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
        <div
          className="bg-background flex items-center justify-center overflow-hidden p-4 [&_svg]:h-auto [&_svg]:max-h-[600px] [&_svg]:w-full [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: sanitizeSvg(data.svg) }}
        />
        {data.caption ? (
          <p className="text-muted-foreground border-t px-3 py-2 text-xs">
            {data.caption}
          </p>
        ) : null}
      </div>
    );
  },
});
