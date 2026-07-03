import { z } from "zod";
import type { QuizQuestion } from "@/features/transformer";

/**
 * Build a Zod schema for a single answer given the question type.
 * The AssessmentEngine calls this per-step to validate the current
 * form field before enabling "Next".
 *
 * Answer payload conventions:
 *   SINGLE_SELECT       → string (the selected 0-based index as a string)
 *   TRUE_FALSE          → "true" | "false"
 *   MULTI_SELECT        → string[] (array of selected index strings)
 *   MATCH_THE_FOLLOWING → Record<leftId, rightId>
 */
export function answerSchemaFor(q: QuizQuestion): z.ZodType {
  switch (q.type) {
    case "SINGLE_SELECT":
      return z.string().min(1, "Pick an option");
    case "TRUE_FALSE":
      return z.enum(["true", "false"]);
    case "MULTI_SELECT":
      return z
        .array(z.string())
        .min(1, "Select at least one option");
    case "MATCH_THE_FOLLOWING": {
      const shape: Record<string, z.ZodString> = {};
      for (const li of q.leftItems) shape[li.id] = z.string().min(1);
      return z.object(shape).refine(
        (v) => q.leftItems.every((li) => v[li.id]),
        { message: "Match every item" },
      );
    }
  }
}

export type QuizAnswer = string | string[] | Record<string, string>;

export interface QuizAnswersMap {
  [questionIndex: number]: QuizAnswer;
}
