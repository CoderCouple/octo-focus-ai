import type { QuizOutput, QuizQuestion } from "@/features/transformer";

/**
 * Coerce a legacy quiz row (pre-4-question-types) into the discriminated
 * union shape. Rows created before the schema change only have
 * `{ question, options, correctIndex, explanation }` — no `type` field.
 * We treat those as SINGLE_SELECT.
 */
export function normalizeQuizOutput(raw: unknown): QuizOutput {
  if (!raw || typeof raw !== "object") return { questions: [] };
  const r = raw as { questions?: unknown };
  if (!Array.isArray(r.questions)) return { questions: [] };
  const questions: QuizQuestion[] = [];
  for (const q of r.questions) {
    const normalized = normalizeQuestion(q);
    if (normalized) questions.push(normalized);
  }
  return { questions };
}

function normalizeQuestion(raw: unknown): QuizQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  const question = typeof q.question === "string" ? q.question : "";
  if (!question) return null;
  const explanation = typeof q.explanation === "string" ? q.explanation : undefined;

  const type =
    typeof q.type === "string"
      ? q.type
      : Array.isArray(q.options) && typeof q.correctIndex === "number"
        ? "SINGLE_SELECT"
        : null;

  if (type === "SINGLE_SELECT") {
    const options = Array.isArray(q.options) ? (q.options as unknown[]).map(String) : [];
    const correctIndex = typeof q.correctIndex === "number" ? q.correctIndex : 0;
    if (options.length < 2) return null;
    return { type: "SINGLE_SELECT", question, options, correctIndex, explanation };
  }
  if (type === "MULTI_SELECT") {
    const options = Array.isArray(q.options) ? (q.options as unknown[]).map(String) : [];
    const correctIndices = Array.isArray(q.correctIndices)
      ? (q.correctIndices as unknown[])
          .filter((n): n is number => typeof n === "number")
      : [];
    if (options.length < 2 || correctIndices.length === 0) return null;
    return { type: "MULTI_SELECT", question, options, correctIndices, explanation };
  }
  if (type === "TRUE_FALSE") {
    if (typeof q.correct !== "boolean") return null;
    return { type: "TRUE_FALSE", question, correct: q.correct, explanation };
  }
  if (type === "MATCH_THE_FOLLOWING") {
    const leftItems = normalizeItemArr(q.leftItems);
    const rightItems = normalizeItemArr(q.rightItems);
    const correctMap =
      q.correctMap && typeof q.correctMap === "object"
        ? Object.fromEntries(
            Object.entries(q.correctMap as Record<string, unknown>).filter(
              (e): e is [string, string] => typeof e[1] === "string",
            ),
          )
        : {};
    if (leftItems.length === 0 || rightItems.length !== leftItems.length) return null;
    return {
      type: "MATCH_THE_FOLLOWING",
      question,
      leftItems,
      rightItems,
      correctMap,
      explanation,
    };
  }
  return null;
}

function normalizeItemArr(v: unknown): Array<{ id: string; label: string }> {
  if (!Array.isArray(v)) return [];
  return v
    .map((it): { id: string; label: string } | null => {
      if (!it || typeof it !== "object") return null;
      const o = it as Record<string, unknown>;
      if (typeof o.id !== "string" || typeof o.label !== "string") return null;
      return { id: o.id, label: o.label };
    })
    .filter((x): x is { id: string; label: string } => x !== null);
}
