"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { ChevronLeft, ChevronRight, Layers, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { getTransformationClientApi } from "@/features/transformer/api/transformer-client-api";
import type { FlashcardsOutput } from "@/features/transformer/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PLACEHOLDER: FlashcardsOutput = {
  cards: [{ front: "Placeholder", back: "Replace via the Transformer." }],
};

export const flashcardsBlockConfig = {
  type: "flashcards" as const,
  propSchema: {
    transformationId: { default: "" },
    snapshot: { default: "" },
    title: { default: "" },
  },
  content: "none" as const,
};

function parseSnapshot(raw: string): FlashcardsOutput {
  if (!raw) return PLACEHOLDER;
  try {
    const parsed = JSON.parse(raw) as FlashcardsOutput;
    if (parsed && Array.isArray(parsed.cards) && parsed.cards.length > 0) {
      return parsed;
    }
  } catch {
    // fall through
  }
  return PLACEHOLDER;
}

function outputToMarkdown(flash: FlashcardsOutput, title: string): string {
  const parts: string[] = [];
  if (title) parts.push(`## ${title}`);
  parts.push("| Front | Back |");
  parts.push("|---|---|");
  for (const c of flash.cards) {
    parts.push(`| ${c.front.replace(/\|/g, "\\|")} | ${c.back.replace(/\|/g, "\\|")} |`);
  }
  return parts.join("\n");
}

export const FlashcardsBlock = createReactBlockSpec(flashcardsBlockConfig, {
  toExternalHTML: ({ block }) => {
    const flash = parseSnapshot(block.props.snapshot as string);
    const title = (block.props.title as string) || "";
    return <pre>{outputToMarkdown(flash, title)}</pre>;
  },
  render: ({ block, editor }) => {
    const transformationId = (block.props.transformationId as string) || "";
    const snapshot = (block.props.snapshot as string) || "";
    const title = (block.props.title as string) || "";
    const [data, setData] = useState<FlashcardsOutput>(() => parseSnapshot(snapshot));
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);

    useEffect(() => {
      if (!transformationId) return;
      let alive = true;
      void getTransformationClientApi(transformationId).then((row) => {
        if (!alive) return;
        const next = row.output as FlashcardsOutput;
        if (!next || !Array.isArray(next.cards)) return;
        setData(next);
        if (editor.isEditable) {
          const nextSnapshot = JSON.stringify(next);
          if (nextSnapshot !== snapshot) {
            editor.updateBlock(block, {
              props: { snapshot: nextSnapshot, title: row.title || title },
            });
          }
        }
      });
      return () => {
        alive = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transformationId]);

    const card = data.cards[Math.min(index, data.cards.length - 1)]!;
    const total = data.cards.length;

    function step(delta: number) {
      const next = Math.max(0, Math.min(total - 1, index + delta));
      setIndex(next);
      setFlipped(false);
    }

    return (
      <div className="bg-card group relative w-full max-w-full overflow-hidden rounded-xl border">
        <header className="flex items-center justify-between gap-2 border-b px-3 py-2 text-sm font-medium">
          <div className="flex items-center gap-2">
            <Layers className="size-4" />
            <span>{title || "Flashcards"}</span>
            <span className="text-muted-foreground text-xs">
              · card {index + 1}/{total}
            </span>
          </div>
        </header>
        <div className="flex flex-col items-center gap-3 p-6">
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            className={cn(
              "border-border bg-background hover:border-foreground/40 flex min-h-32 w-full max-w-md items-center justify-center rounded-lg border p-6 text-center transition-colors",
              flipped && "bg-foreground/5",
            )}
          >
            <div className="space-y-2">
              <p className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                {flipped ? "Back" : "Front"}
              </p>
              <p className="text-sm whitespace-pre-wrap">
                {flipped ? card.back : card.front}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              onClick={() => step(-1)}
              disabled={index === 0}
              aria-label="Previous card"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => setFlipped((v) => !v)}
            >
              <RotateCcw className="size-3" />
              Flip
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              onClick={() => step(1)}
              disabled={index === total - 1}
              aria-label="Next card"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  },
});
