"use client";

import { normalizeQuizOutput } from "../lib/normalize";
import type { QuizOutput } from "@/features/transformer";

/**
 * Read-only summary view of a quiz — used in the detail page preview
 * and by the note block until the interactive AssessmentEngine
 * (Stage 30) is wired in. Shows the answer key so the reader can scan
 * the quiz without taking it.
 */
export function QuizReadonlyView({ data }: { data: QuizOutput }) {
  const questions = normalizeQuizOutput(data).questions;
  if (questions.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">No questions in this quiz.</p>
    );
  }
  return (
    <div className="space-y-4">
      {questions.map((q, i) => (
        <div key={i}>
          <p className="mb-1 text-sm font-medium">
            {i + 1}. {q.question}
            <span className="text-muted-foreground ml-2 text-[10px] uppercase">
              {q.type.replace(/_/g, " ").toLowerCase()}
            </span>
          </p>
          {q.type === "SINGLE_SELECT" ? (
            <ul className="space-y-0.5 text-sm">
              {q.options.map((opt, j) => (
                <li
                  key={j}
                  className={
                    j === q.correctIndex
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }
                >
                  {j === q.correctIndex ? "✓ " : "  "}
                  {opt}
                </li>
              ))}
            </ul>
          ) : null}
          {q.type === "MULTI_SELECT" ? (
            <ul className="space-y-0.5 text-sm">
              {q.options.map((opt, j) => {
                const correct = q.correctIndices.includes(j);
                return (
                  <li
                    key={j}
                    className={
                      correct ? "text-foreground font-medium" : "text-muted-foreground"
                    }
                  >
                    {correct ? "✓ " : "  "}
                    {opt}
                  </li>
                );
              })}
            </ul>
          ) : null}
          {q.type === "TRUE_FALSE" ? (
            <p className="text-sm">
              Answer: <span className="font-medium">{q.correct ? "True" : "False"}</span>
            </p>
          ) : null}
          {q.type === "MATCH_THE_FOLLOWING" ? (
            <ul className="space-y-0.5 text-sm">
              {q.leftItems.map((li) => {
                const rightId = q.correctMap[li.id];
                const right = q.rightItems.find((r) => r.id === rightId);
                return (
                  <li key={li.id} className="text-muted-foreground">
                    <span className="text-foreground font-medium">{li.label}</span>
                    <span className="mx-2">→</span>
                    <span>{right?.label ?? "?"}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {q.explanation ? (
            <p className="text-muted-foreground mt-1 text-xs italic">{q.explanation}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
