"use client";

import { createReactBlockSpec } from "@blocknote/react";
import { HelpCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { AssessmentEngine } from "@/features/quiz/components/assessment-engine";
import { normalizeQuizOutput } from "@/features/quiz/lib/normalize";
import { getTransformationClientApi } from "@/features/transformer/api/transformer-client-api";
import type { QuizOutput } from "@/features/transformer/types";

const PLACEHOLDER: QuizOutput = {
  questions: [
    {
      type: "SINGLE_SELECT",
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
    return normalizeQuizOutput(JSON.parse(raw));
  } catch {
    return PLACEHOLDER;
  }
}

function outputToMarkdown(quiz: QuizOutput, title: string): string {
  const parts: string[] = [];
  if (title) parts.push(`## ${title}`);
  quiz.questions.forEach((q, i) => {
    parts.push(`${i + 1}. ${q.question}  _[${q.type.toLowerCase()}]_`);
    if (q.type === "SINGLE_SELECT") {
      q.options.forEach((opt, j) => {
        parts.push(`   ${j === q.correctIndex ? "✅" : "-"} ${opt}`);
      });
    } else if (q.type === "MULTI_SELECT") {
      q.options.forEach((opt, j) => {
        parts.push(`   ${q.correctIndices.includes(j) ? "✅" : "-"} ${opt}`);
      });
    } else if (q.type === "TRUE_FALSE") {
      parts.push(`   ✅ ${q.correct ? "True" : "False"}`);
    } else {
      q.leftItems.forEach((li) => {
        const r = q.rightItems.find((ri) => ri.id === q.correctMap[li.id]);
        parts.push(`   - ${li.label} → ${r?.label ?? "?"}`);
      });
    }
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
      // Public / read-only views can't hit the authed /transformations
      // endpoint (403). They render off the embedded `snapshot` only.
      if (!transformationId || !editor.isEditable) return;
      let alive = true;
      void getTransformationClientApi(transformationId)
        .then((row) => {
          if (!alive) return;
          const next = normalizeQuizOutput(row.output);
          if (!next.questions.length) return;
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
        <header className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium">
          <HelpCircle className="size-4" />
          <span>{title || "Quiz"}</span>
          <span className="text-muted-foreground text-xs">
            · {data.questions.length} question{data.questions.length === 1 ? "" : "s"}
          </span>
        </header>
        <div className="bg-background p-4">
          <AssessmentEngine
            data={data}
            storageKey={transformationId ? `quiz-block-${transformationId}` : null}
          />
        </div>
      </div>
    );
  },
});
