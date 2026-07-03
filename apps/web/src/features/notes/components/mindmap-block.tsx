"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { Network } from "lucide-react";
import mermaid from "mermaid";
import { useEffect, useMemo, useRef, useState } from "react";
import { MindMap, MindMapControls } from "@/components/ui/mindmap";
import { mermaidToMindElixir } from "@/features/transformer/lib/mermaid-to-mindmap";

const DEFAULT_MERMAID = `mindmap
  root((Topic))
    Branch A
      Leaf 1
      Leaf 2
    Branch B
      Leaf 3`;

export const mindmapBlockConfig = {
  type: "mindmap" as const,
  propSchema: {
    /** Mermaid mindmap source — the canonical storage format. */
    code: { default: DEFAULT_MERMAID },
    /** Optional title shown above the mind map. */
    title: { default: "" },
    /** Fixed height for the mind map viewport. */
    height: { default: 480 },
  },
  content: "none" as const,
};

let mermaidInitialized = false;
function ensureMermaidInitialized() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: "neutral",
    securityLevel: "loose",
    fontFamily: "inherit",
  });
  mermaidInitialized = true;
}

export const MindMapBlock = createReactBlockSpec(mindmapBlockConfig, {
  toExternalHTML: ({ block }) => {
    const code = (block.props.code as string) ?? "";
    return (
      <pre>
        <code className="language-mermaid">{code}</code>
      </pre>
    );
  },
  render: ({ block }) => {
    const code = (block.props.code as string) || DEFAULT_MERMAID;
    const title = (block.props.title as string) || "";
    const height = (block.props.height as number) || 480;

    const parsed = useMemo(() => mermaidToMindElixir(code), [code]);

    // If the mermaid text parses cleanly into a mind-elixir tree,
    // render the interactive component. Otherwise fall back to the
    // static mermaid SVG.
    if (parsed) {
      return (
        <div className="bg-card group relative w-full max-w-full overflow-hidden rounded-xl border">
          <header className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium">
            <Network className="size-4" />
            <span>{title || "Mind Map"}</span>
          </header>
          <div style={{ height }} className="relative">
            <MindMap data={parsed} readonly monochrome fit>
              <MindMapControls position="bottom-right" />
            </MindMap>
          </div>
        </div>
      );
    }

    return <MermaidFallback code={code} title={title} height={height} />;
  },
});

function MermaidFallback({
  code,
  title,
  height,
}: {
  code: string;
  title: string;
  height: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current || !code) return;
    ensureMermaidInitialized();
    const id = `mm-fallback-${Math.random().toString(36).slice(2)}`;
    mermaid
      .render(id, code)
      .then(({ svg }) => {
        if (ref.current) ref.current.innerHTML = svg;
      })
      .catch((e: unknown) => {
        setErr(e instanceof Error ? e.message : "Failed to render");
      });
  }, [code]);

  return (
    <div className="bg-card relative w-full max-w-full overflow-hidden rounded-xl border">
      <header className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium">
        <Network className="size-4" />
        <span>{title || "Mind Map"}</span>
      </header>
      <div
        ref={ref}
        style={{ height }}
        className="flex items-center justify-center overflow-auto p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
      />
      {err ? (
        <p className="text-destructive px-3 pb-2 text-xs">{err}</p>
      ) : null}
    </div>
  );
}
