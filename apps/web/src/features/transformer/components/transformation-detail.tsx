"use client";

import { AlertCircle, ArrowUpRight, FileText, Loader2, Share2 } from "lucide-react";
import mermaid from "mermaid";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MindMap, MindMapControls } from "@/components/ui/mindmap";
import { Toggle } from "@/components/ui/toggle";
import { usePollTransformation } from "../hooks/use-transformer";
import { mermaidToMindElixir } from "../lib/mermaid-to-mindmap";
import { InsertIntoNoteDialog } from "./insert-into-note-dialog";
import { FlashcardsDeck } from "@/features/notes/components/flashcards-block";
import { AssessmentEngine } from "@/features/quiz/components/assessment-engine";
import { normalizeQuizOutput } from "@/features/quiz/lib/normalize";
import { OUTPUT_META } from "../lib/output-meta";
import { ShareTransformationDialog } from "./share-transformation-dialog";
import type {
  FlashcardsOutput,
  InfographicOutput,
  MarkdownOutput,
  MindmapOutput,
  QuizOutput,
  Transformation,
} from "../types";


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

function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "")
    .replace(/\sxlink:href\s*=\s*"[^"]*"/gi, "")
    .replace(/javascript:/gi, "");
}

export function TransformationDetail({
  initial,
  readOnly = false,
}: {
  initial: Transformation;
  /** Public share view — hides authenticated actions. */
  readOnly?: boolean;
}) {
  const { data } = usePollTransformation(readOnly ? null : initial.id, initial);
  const [rawView, setRawView] = useState(false);
  const [insertOpen, setInsertOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [localRow, setLocalRow] = useState<Transformation>(initial);
  const row = data ?? localRow;

  const running = row.status === "running" || row.status === "pending";

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            {(() => {
              const meta = OUTPUT_META[row.outputKind];
              const Icon = meta.icon;
              return (
                <Badge variant="outline" className="gap-1.5">
                  <Icon className="size-3" />
                  {meta.label}
                </Badge>
              );
            })()}
            <Badge variant="outline" className="capitalize">
              {row.sourceKind}
            </Badge>
            <Badge
              variant={
                row.status === "succeeded"
                  ? "default"
                  : row.status === "failed"
                    ? "destructive"
                    : "secondary"
              }
              className="capitalize"
            >
              {row.status}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold">{row.title}</h1>
        </div>
        {row.status === "succeeded" ? (
          <div className="flex items-center gap-2">
            <Toggle
              pressed={rawView}
              onPressedChange={setRawView}
              size="sm"
              aria-label="Raw markdown view"
              title="Raw markdown view"
            >
              <FileText className="size-3.5" />
              {rawView ? "Rich" : "Raw"}
            </Toggle>
            {!readOnly ? (
              <>
                <Button size="sm" variant="outline" onClick={() => setShareOpen(true)}>
                  <Share2 className="size-3.5" />
                  {row.publicSlug ? "Shared" : "Share"}
                </Button>
                <Button size="sm" onClick={() => setInsertOpen(true)}>
                  <ArrowUpRight className="size-3.5" />
                  Add to note
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      {!readOnly ? (
        <>
          <InsertIntoNoteDialog
            open={insertOpen}
            onOpenChange={setInsertOpen}
            workspaceId={row.workspaceId}
            transformation={row}
          />
          <ShareTransformationDialog
            open={shareOpen}
            onOpenChange={setShareOpen}
            transformation={row}
            onUpdate={setLocalRow}
          />
        </>
      ) : null}

      {running ? (
        <Card className="flex items-center gap-2 p-4">
          <Loader2 className="size-4 animate-spin" />
          <span className="text-sm">Running… this page auto-refreshes.</span>
        </Card>
      ) : null}

      {row.status === "failed" ? (
        <Card className="border-destructive/50 bg-destructive/5 flex items-start gap-2 p-4">
          <AlertCircle className="size-4 shrink-0" />
          <div className="text-sm">
            <p className="font-medium">Transformation failed</p>
            <p className="text-muted-foreground">{row.errorMessage ?? "Unknown error"}</p>
          </div>
        </Card>
      ) : null}

      {row.status === "succeeded" ? (
        <Card className="p-4">
          {rawView ? (
            <pre className="overflow-x-auto text-xs whitespace-pre-wrap">
              {renderRaw(row)}
            </pre>
          ) : (
            <OutputPreview row={row} />
          )}
        </Card>
      ) : null}

      <Card className="p-4">
        <h2 className="text-muted-foreground mb-2 text-xs font-medium tracking-wide uppercase">
          Source
        </h2>
        {row.sourceUrl ? (
          <p className="text-sm">
            <a
              href={row.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              {row.sourceUrl}
            </a>
          </p>
        ) : null}
        {row.sourceText ? (
          <details className="mt-2">
            <summary className="text-muted-foreground cursor-pointer text-xs">
              Show extracted text ({row.sourceText.length.toLocaleString()} chars)
            </summary>
            <pre className="text-muted-foreground mt-2 max-h-80 overflow-auto text-xs whitespace-pre-wrap">
              {row.sourceText}
            </pre>
          </details>
        ) : null}
      </Card>
    </div>
  );
}

function OutputPreview({ row }: { row: Transformation }) {
  switch (row.outputKind) {
    case "quiz":
      return (
        <QuizPreview
          data={row.output as QuizOutput}
          storageKey={`quiz-detail-${row.id}`}
        />
      );
    case "flashcards":
      return <FlashcardsPreview data={row.output as FlashcardsOutput} />;
    case "infographic":
      return <InfographicPreview data={row.output as InfographicOutput} />;
    case "mindmap":
      return <MindmapPreview data={row.output as MindmapOutput} />;
    case "markdown":
      return <MarkdownPreview data={row.output as MarkdownOutput} />;
  }
}

function QuizPreview({ data, storageKey }: { data: QuizOutput; storageKey: string }) {
  return <AssessmentEngine data={data} storageKey={storageKey} />;
}

function FlashcardsPreview({ data }: { data: FlashcardsOutput }) {
  if (!data.cards || data.cards.length === 0) return null;
  return (
    <div className="flex justify-center py-4">
      <FlashcardsDeck cards={data.cards} />
    </div>
  );
}

function InfographicPreview({ data }: { data: InfographicOutput }) {
  return (
    <div>
      {data.title ? <p className="mb-2 text-sm font-medium">{data.title}</p> : null}
      {data.dsl ? (
        <AntvInfographicRender dsl={data.dsl} />
      ) : (
        <div
          className="[&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-h-[600px] [&_svg]:w-full [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: sanitizeSvg(data.svg ?? "") }}
        />
      )}
      {data.caption ? (
        <p className="text-muted-foreground mt-2 text-xs">{data.caption}</p>
      ) : null}
    </div>
  );
}

function AntvInfographicRender({ dsl }: { dsl: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current || !dsl) return;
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
      className="bg-background relative overflow-auto rounded-lg border"
      style={{ minHeight: 560, maxHeight: "80vh" }}
    >
      <div ref={ref} className="min-h-full w-full" />
      {err ? (
        <p className="text-destructive absolute bottom-2 left-2 text-xs">{err}</p>
      ) : null}
    </div>
  );
}

function MindmapPreview({ data }: { data: MindmapOutput }) {
  const mermaidText = data.mermaid ?? "";
  const parsed = useMemo(() => mermaidToMindElixir(mermaidText), [mermaidText]);

  if (parsed) {
    return (
      <div>
        {data.title ? <p className="mb-2 text-sm font-medium">{data.title}</p> : null}
        <div className="relative h-[520px] overflow-hidden rounded-lg border">
          <MindMap data={parsed} readonly monochrome fit>
            <MindMapControls position="bottom-right" />
          </MindMap>
        </div>
      </div>
    );
  }

  // Fallback — parse failed, render static mermaid SVG.
  return <MindmapMermaidFallback data={data} />;
}

function MindmapMermaidFallback({ data }: { data: MindmapOutput }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !data.mermaid) return;
    ensureMermaidInitialized();
    const id = `xfm-mindmap-fb-${Math.random().toString(36).slice(2)}`;
    mermaid
      .render(id, data.mermaid)
      .then(({ svg }) => {
        if (ref.current) ref.current.innerHTML = svg;
      })
      .catch((err: unknown) => {
        if (ref.current) {
          ref.current.innerHTML = `<pre class="text-xs text-destructive">${
            err instanceof Error ? err.message : "Failed to render mindmap"
          }</pre>`;
        }
      });
  }, [data.mermaid]);
  return (
    <div>
      {data.title ? <p className="mb-2 text-sm font-medium">{data.title}</p> : null}
      <div ref={ref} className="[&_svg]:mx-auto [&_svg]:w-full [&_svg]:max-w-full" />
    </div>
  );
}

function MarkdownPreview({ data }: { data: MarkdownOutput }) {
  return (
    <pre className="text-sm whitespace-pre-wrap">{data.markdown ?? ""}</pre>
  );
}

/** Emit a plain-text/markdown representation for the Raw toggle. */
function renderRaw(row: Transformation): string {
  const output = row.output as
    | QuizOutput
    | FlashcardsOutput
    | InfographicOutput
    | MindmapOutput
    | MarkdownOutput;

  switch (row.outputKind) {
    case "quiz": {
      const normalized = normalizeQuizOutput(output);
      return normalized.questions
        .map((qq, i) => {
          const expl = qq.explanation ? `\n   > ${qq.explanation}` : "";
          if (qq.type === "SINGLE_SELECT") {
            const opts = qq.options
              .map((o, j) => `   ${j === qq.correctIndex ? "✅" : "-"} ${o}`)
              .join("\n");
            return `${i + 1}. ${qq.question}\n${opts}${expl}`;
          }
          if (qq.type === "MULTI_SELECT") {
            const opts = qq.options
              .map((o, j) => `   ${qq.correctIndices.includes(j) ? "✅" : "-"} ${o}`)
              .join("\n");
            return `${i + 1}. ${qq.question} [multi]\n${opts}${expl}`;
          }
          if (qq.type === "TRUE_FALSE") {
            return `${i + 1}. ${qq.question}\n   ✅ ${qq.correct ? "True" : "False"}${expl}`;
          }
          const pairs = qq.leftItems
            .map((li) => {
              const r = qq.rightItems.find((ri) => ri.id === qq.correctMap[li.id]);
              return `   - ${li.label} → ${r?.label ?? "?"}`;
            })
            .join("\n");
          return `${i + 1}. ${qq.question}\n${pairs}${expl}`;
        })
        .join("\n\n");
    }
    case "flashcards": {
      const f = output as FlashcardsOutput;
      const rows = (f.cards ?? [])
        .map((c) => `| ${c.front.replace(/\|/g, "\\|")} | ${c.back.replace(/\|/g, "\\|")} |`)
        .join("\n");
      return `| Front | Back |\n|---|---|\n${rows}`;
    }
    case "mindmap":
      return (output as MindmapOutput).mermaid ?? "";
    case "markdown":
      return (output as MarkdownOutput).markdown ?? "";
    case "infographic":
      return (output as InfographicOutput).svg ?? "";
  }
}
