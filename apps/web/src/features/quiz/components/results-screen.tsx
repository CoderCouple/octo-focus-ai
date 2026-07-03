"use client";

import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { QuizQuestion } from "@/features/transformer";
import { scoreColor, type QuizScore } from "../lib/scoring";

export interface ResultsScreenProps {
  questions: QuizQuestion[];
  score: QuizScore;
  onRetake: () => void;
}

const COLOR_CLASS: Record<ReturnType<typeof scoreColor>, string> = {
  success: "text-emerald-600 dark:text-emerald-400",
  warn: "text-amber-600 dark:text-amber-400",
  danger: "text-destructive",
};

export function ResultsScreen({ questions, score, onRetake }: ResultsScreenProps) {
  const bucket = scoreColor(score.percent);
  const percentClass = COLOR_CLASS[bucket];

  return (
    <div className="space-y-4">
      <Card className="p-6 text-center">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Your score
        </p>
        <p className={cn("mt-2 text-5xl font-semibold tabular-nums", percentClass)}>
          {score.percent}%
        </p>
        <p className="text-muted-foreground mt-1 text-sm">
          {score.correct} of {score.total} correct
        </p>
        <div className="bg-muted mt-4 h-2 w-full overflow-hidden rounded-full">
          <div
            className={cn(
              "h-full transition-all duration-500",
              bucket === "success" && "bg-emerald-500",
              bucket === "warn" && "bg-amber-500",
              bucket === "danger" && "bg-destructive",
            )}
            style={{ width: `${score.percent}%` }}
          />
        </div>
        <Button className="mt-6" onClick={onRetake} variant="outline">
          <RotateCcw className="size-3.5" />
          Retake Assessment
        </Button>
      </Card>

      <div className="space-y-2">
        {questions.map((q, i) => {
          const correct = score.perQuestion[i]?.correct ?? false;
          return (
            <Card
              key={i}
              className={cn(
                "flex items-start gap-3 p-3",
                correct
                  ? "border-emerald-500/50 dark:border-emerald-400/40"
                  : "border-destructive/50",
              )}
            >
              {correct ? (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
              ) : (
                <XCircle className="text-destructive size-4 shrink-0" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {i + 1}. {q.question}
                </p>
                {q.explanation ? (
                  <p className="text-muted-foreground mt-1 text-xs italic">
                    {q.explanation}
                  </p>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
