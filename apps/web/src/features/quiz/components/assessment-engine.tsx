"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { QuizOutput, QuizQuestion } from "@/features/transformer";
import { useQuizStorage } from "../hooks/use-quiz-storage";
import { normalizeQuizOutput } from "../lib/normalize";
import type { QuizAnswer } from "../lib/schema";
import { scoreQuiz } from "../lib/scoring";
import { QuestionMatch } from "./question-match";
import { QuestionMultiSelect } from "./question-multi-select";
import { QuestionSingleSelect } from "./question-single-select";
import { QuestionTrueFalse } from "./question-true-false";
import { ResultsScreen } from "./results-screen";

const TRANSITION = { duration: 0.2, ease: "easeInOut" as const };

export interface AssessmentEngineProps {
  /** Quiz output — pre-normalized or legacy shape both accepted. */
  data: QuizOutput;
  /**
   * Unique storage key so answers persist per quiz. Pass the
   * transformationId when the quiz is embedded from the Transformer;
   * pass null to disable persistence (public share view etc).
   */
  storageKey?: string | null;
}

/**
 * Multi-step interactive quiz runner. Loops through the questions,
 * validates the current answer before enabling Next, and shows the
 * ResultsScreen when the last step submits.
 *
 * Progress persists to localStorage per `storageKey`. First render
 * is safe for SSR: state starts empty; the hydration hook reads
 * storage post-mount to avoid a mismatch.
 */
export function AssessmentEngine({ data, storageKey = null }: AssessmentEngineProps) {
  const questions = useMemo(() => normalizeQuizOutput(data).questions, [data]);
  const { state, hydrated, setStepIndex, setAnswer, submit, reset } =
    useQuizStorage(storageKey);
  const startFiredRef = useRef(false);
  const submitFiredRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  // Fire start once the user actually engages (first answer set).
  useEffect(() => {
    if (startFiredRef.current) return;
    const hasAnswer = Object.values(state.answers).some(
      (a) => a !== undefined && a !== null,
    );
    if (!hasAnswer) return;
    startFiredRef.current = true;
    startedAtRef.current = Date.now();
    track(EVENTS.PUBLIC_TRANSFORMER_START, {
      output_kind: "quiz",
      resource_id: storageKey ?? null,
      question_count: questions.length,
    });
  }, [state.answers, questions.length, storageKey]);

  if (!hydrated) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-12 text-sm">
        <Loader2 className="size-4 animate-spin" />
        <span>Loading…</span>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No questions in this quiz.
      </p>
    );
  }

  if (state.submitted) {
    const score = scoreQuiz(questions, state.answers);
    if (!submitFiredRef.current) {
      submitFiredRef.current = true;
      const timeMs = startedAtRef.current ? Date.now() - startedAtRef.current : null;
      const total = questions.length;
      const scorePct = total > 0 ? Math.round((score.correct / total) * 100) : 0;
      track(EVENTS.PUBLIC_TRANSFORMER_QUIZ_SUBMIT, {
        resource_id: storageKey ?? null,
        question_count: total,
        correct: score.correct,
        score_pct: scorePct,
        time_ms: timeMs,
      });
    }
    return (
      <ResultsScreen
        questions={questions}
        score={score}
        onRetake={reset}
      />
    );
  }

  const step = Math.min(state.stepIndex, questions.length - 1);
  const q = questions[step]!;
  const answer = state.answers[step];
  const canAdvance = isAnswered(q, answer);
  const isLast = step === questions.length - 1;
  const progress = ((step + 1) / questions.length) * 100;

  function handleNext() {
    track(EVENTS.PUBLIC_TRANSFORMER_QUIZ_ANSWER, {
      resource_id: storageKey ?? null,
      question_index: step,
      question_type: q.type,
      is_last: isLast,
    });
    if (isLast) submit();
    else setStepIndex(step + 1);
  }
  function handlePrev() {
    if (step > 0) setStepIndex(step - 1);
  }

  return (
    <Card className="mx-auto max-w-2xl overflow-hidden">
      <div className="bg-card sticky top-0 z-10 border-b p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium">
            Question {step + 1} of {questions.length}
          </span>
          <span className="text-muted-foreground uppercase">
            {q.type.replace(/_/g, " ").toLowerCase()}
          </span>
        </div>
        <Progress value={progress} className="h-1" />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={TRANSITION}
          className="space-y-4 p-6"
        >
          <p className="text-lg font-semibold">{q.question}</p>
          {q.type === "SINGLE_SELECT" ? (
            <QuestionSingleSelect
              question={q}
              value={answer as string | undefined}
              onChange={(v) => setAnswer(step, v)}
            />
          ) : null}
          {q.type === "TRUE_FALSE" ? (
            <QuestionTrueFalse
              question={q}
              value={answer as string | undefined}
              onChange={(v) => setAnswer(step, v)}
            />
          ) : null}
          {q.type === "MULTI_SELECT" ? (
            <QuestionMultiSelect
              question={q}
              value={answer as string[] | undefined}
              onChange={(v) => setAnswer(step, v)}
            />
          ) : null}
          {q.type === "MATCH_THE_FOLLOWING" ? (
            <QuestionMatch
              question={q}
              value={answer as Record<string, string> | undefined}
              onChange={(v) => setAnswer(step, v)}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-2 border-t p-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrev}
          disabled={step === 0}
        >
          <ChevronLeft className="size-3.5" />
          Previous
        </Button>
        <Button size="sm" onClick={handleNext} disabled={!canAdvance}>
          {isLast ? "Submit Assessment" : "Next Question"}
          {!isLast ? <ChevronRight className="size-3.5" /> : null}
        </Button>
      </div>
    </Card>
  );
}

function isAnswered(q: QuizQuestion, answer: QuizAnswer | undefined): boolean {
  if (answer === undefined || answer === null) return false;
  switch (q.type) {
    case "SINGLE_SELECT":
    case "TRUE_FALSE":
      return typeof answer === "string" && answer.length > 0;
    case "MULTI_SELECT":
      return Array.isArray(answer) && answer.length > 0;
    case "MATCH_THE_FOLLOWING": {
      if (typeof answer !== "object" || Array.isArray(answer)) return false;
      const map = answer as Record<string, string>;
      return q.leftItems.every((li) => Boolean(map[li.id]));
    }
  }
}
