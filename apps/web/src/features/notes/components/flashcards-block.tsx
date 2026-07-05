"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { Layers } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FlashcardArray, type IFlashcard } from "react-quizlet-flashcard";
import "react-quizlet-flashcard/dist/index.css";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import { getTransformationClientApi } from "@/features/transformer/api/transformer-client-api";
import type { FlashcardsOutput } from "@/features/transformer/types";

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

    useEffect(() => {
      // Public / read-only views can't hit the authed /transformations
      // endpoint (403). They render off the embedded `snapshot` only.
      if (!transformationId || !editor.isEditable) return;
      let alive = true;
      void getTransformationClientApi(transformationId)
        .then((row) => {
          if (!alive) return;
          const next = row.output as FlashcardsOutput;
          if (!next || !Array.isArray(next.cards)) return;
          setData(next);
          const nextSnapshot = JSON.stringify(next);
          if (nextSnapshot !== snapshot) {
            editor.updateBlock(block, {
              props: { snapshot: nextSnapshot, title: row.title || title },
            });
          }
        })
        .catch(() => {
          // Non-fatal — snapshot render already succeeded.
        });
      return () => {
        alive = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transformationId]);

    return (
      <div className="bg-card group relative w-full max-w-full overflow-hidden rounded-xl border">
        <header className="flex items-center justify-between border-b px-3 py-2 text-sm font-medium">
          <div className="flex items-center gap-2">
            <Layers className="size-4" />
            <span>{title || "Flashcards"}</span>
            <span className="text-muted-foreground text-xs">
              · {data.cards.length} card{data.cards.length === 1 ? "" : "s"}
            </span>
          </div>
        </header>
        <div className="bg-background flex justify-center p-6">
          <FlashcardsDeck cards={data.cards} />
        </div>
      </div>
    );
  },
});

/**
 * Deck powered by `react-quizlet-flashcard`. Front/back accept
 * ReactElement children — we wrap the text in a styled div for
 * consistent typography.
 */
export function FlashcardsDeck({ cards }: { cards: FlashcardsOutput["cards"] }) {
  useEffect(() => {
    // Fire once per mount — treated as "user encountered a flashcards deck".
    track(EVENTS.PUBLIC_TRANSFORMER_START, {
      output_kind: "flashcards",
      deck_size: cards.length,
    });
  }, [cards.length]);

  const deck = useMemo<IFlashcard[]>(
    () =>
      cards.map((c) => ({
        front: {
          html: <CardFace side="Front" text={c.front} />,
        },
        back: {
          html: <CardFace side="Back" text={c.back} />,
        },
      })),
    [cards],
  );

  return (
    <div className="w-full max-w-md">
      <FlashcardArray deck={deck} />
    </div>
  );
}

function CardFace({ side, text }: { side: "Front" | "Back"; text: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 py-8 text-center">
      <p className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
        {side}
      </p>
      <p className="text-sm whitespace-pre-wrap">{text}</p>
    </div>
  );
}
