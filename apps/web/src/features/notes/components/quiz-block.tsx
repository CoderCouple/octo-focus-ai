"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { Check, ChevronDown, HelpCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getTransformationClientApi } from "@/features/transformer/api/transformer-client-api";
import type { QuizOutput } from "@/features/transformer/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PLACEHOLDER: QuizOutput = {
  questions: [
    {
      question: "Placeholder question — replace via the Transformer.",
      options: ["A", "B", "C", "D"],
      correctIndex: 0,
    },
  ],
};

export const quizBlockConfig = {
  type: "quiz" as const,
  propSchema: {
    /** Source of truth. When set, block fetches on mount and updates snapshot. */
    transformationId: { default: "" },
    /** JSON-serialized {@link QuizOutput}. Used as offline / public-view fallback. */
    snapshot: { default: "" },
    /** Optional caption / title for the quiz. */
    title: { default: "" },
  },
  content: "none" as const,
};

function parseSnapshot(raw: string): QuizOutput {
  if (!raw) return PLACEHOLDER;
  try {
    const parsed = JSON.parse(raw) as QuizOutput;
    if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      return parsed;
    }
  } catch {
    // fall through
  }
  return PLACEHOLDER;
}

function outputToMarkdown(quiz: QuizOutput, title: string): string {
  const parts: string[] = [];
  if (title) parts.push(`## ${title}`);
  quiz.questions.forEach((q, i) => {
    parts.push(`${i + 1}. ${q.question}`);
    q.options.forEach((opt, j) => {
      const marker = j === q.correctIndex ? "✅" : "-";
      parts.push(`   ${marker} ${opt}`);
    });
    if (q.explanation) parts.push(`   > ${q.explanation}`);
  });
  return parts.join("\n\n");
}

export const QuizBlock = createReactBlockSpec(quizBlockConfig, {
  toExternalHTML: ({ block }) => {
    const quiz = parseSnapshot(block.props.snapshot as string);
    const title = (block.props.title as string) || "";
    return <pre>{outputToMarkdown(quiz, title)}</pre>;
  },
  render: ({ block, editor }) => {
    const transformationId = (block.props.transformationId as string) || "";
    const snapshot = (block.props.snapshot as string) || "";
    const title = (block.props.title as string) || "";
    const [data, setData] = useState<QuizOutput>(() => parseSnapshot(snapshot));

    useEffect(() => {
      if (!transformationId) return;
      let alive = true;
      void getTransformationClientApi(transformationId).then((row) => {
        if (!alive) return;
        const next = row.output as QuizOutput;
        if (!next || !Array.isArray(next.questions)) return;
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

    return (
      <div className="bg-card group relative w-full max-w-full overflow-hidden rounded-xl border">
        <header className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium">
          <HelpCircle className="size-4" />
          <span>{title || "Quiz"}</span>
          <span className="text-muted-foreground text-xs">
            · {data.questions.length} question{data.questions.length === 1 ? "" : "s"}
          </span>
        </header>
        <div className="space-y-4 p-4">
          {data.questions.map((q, i) => (
            <QuestionItem key={i} index={i} question={q} />
          ))}
        </div>
      </div>
    );
  },
});

function QuestionItem({
  index,
  question,
}: {
  index: number;
  question: QuizOutput["questions"][number];
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);

  const answered = picked !== null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">
        {index + 1}. {question.question}
      </p>
      <ul className="space-y-1">
        {question.options.map((opt, j) => {
          const isCorrect = j === question.correctIndex;
          const isPicked = picked === j;
          const state =
            !answered && !showAnswer
              ? "idle"
              : isCorrect
                ? "correct"
                : isPicked
                  ? "incorrect"
                  : "other";
          return (
            <li key={j}>
              <button
                type="button"
                onClick={() => setPicked(j)}
                disabled={answered}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md border px-3 py-1.5 text-left text-sm transition-colors",
                  state === "idle" && "hover:bg-accent",
                  state === "correct" && "border-foreground/40 bg-foreground/5 font-medium",
                  state === "incorrect" && "border-destructive/50 bg-destructive/5",
                  state === "other" && "text-muted-foreground",
                )}
              >
                {state === "correct" ? (
                  <Check className="size-3.5" />
                ) : state === "incorrect" ? (
                  <X className="size-3.5" />
                ) : (
                  <span className="text-muted-foreground w-3.5 text-center text-xs">
                    {String.fromCharCode(65 + j)}
                  </span>
                )}
                <span>{opt}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {answered ? null : (
        <Button
          size="sm"
          variant="ghost"
          className="h-7 gap-1 text-xs"
          onClick={() => setShowAnswer((v) => !v)}
        >
          <ChevronDown className={cn("size-3", showAnswer && "rotate-180")} />
          {showAnswer ? "Hide answer" : "Show answer"}
        </Button>
      )}
      {(answered || showAnswer) && question.explanation ? (
        <p className="text-muted-foreground text-xs italic">{question.explanation}</p>
      ) : null}
    </div>
  );
}
