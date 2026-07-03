import type { QuizQuestion } from "@/features/transformer";
import type { QuizAnswer, QuizAnswersMap } from "./schema";

export interface QuizScore {
  correct: number;
  total: number;
  percent: number;
  perQuestion: Array<{ correct: boolean }>;
}

/**
 * Evaluate a quiz against an answers map. Each question type has its
 * own equality rule:
 *
 *   SINGLE_SELECT       — answer string parses to correctIndex
 *   MULTI_SELECT        — selected indices equal correctIndices (set)
 *   TRUE_FALSE          — "true"/"false" matches boolean
 *   MATCH_THE_FOLLOWING — every left→right pair matches correctMap
 */
export function scoreQuiz(questions: QuizQuestion[], answers: QuizAnswersMap): QuizScore {
  let correct = 0;
  const perQuestion: Array<{ correct: boolean }> = [];
  questions.forEach((q, i) => {
    const isCorrect = isAnswerCorrect(q, answers[i]);
    perQuestion.push({ correct: isCorrect });
    if (isCorrect) correct += 1;
  });
  const total = questions.length;
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  return { correct, total, percent, perQuestion };
}

function isAnswerCorrect(q: QuizQuestion, answer: QuizAnswer | undefined): boolean {
  if (answer === undefined || answer === null) return false;
  switch (q.type) {
    case "SINGLE_SELECT":
      if (typeof answer !== "string") return false;
      return Number.parseInt(answer, 10) === q.correctIndex;
    case "TRUE_FALSE":
      if (typeof answer !== "string") return false;
      return (answer === "true") === q.correct;
    case "MULTI_SELECT": {
      if (!Array.isArray(answer)) return false;
      const picked = answer.map((s) => Number.parseInt(s, 10)).filter((n) => !Number.isNaN(n));
      if (picked.length !== q.correctIndices.length) return false;
      const pickedSet = new Set(picked);
      return q.correctIndices.every((n) => pickedSet.has(n));
    }
    case "MATCH_THE_FOLLOWING": {
      if (typeof answer !== "object" || Array.isArray(answer)) return false;
      const map = answer as Record<string, string>;
      return q.leftItems.every((li) => map[li.id] === q.correctMap[li.id]);
    }
  }
}

export function scoreColor(percent: number): "success" | "warn" | "danger" {
  if (percent >= 70) return "success";
  if (percent >= 40) return "warn";
  return "danger";
}
