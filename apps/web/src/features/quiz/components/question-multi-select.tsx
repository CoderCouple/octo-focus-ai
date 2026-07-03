"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { QuizQuestion } from "@/features/transformer";

export interface QuestionMultiSelectProps {
  question: Extract<QuizQuestion, { type: "MULTI_SELECT" }>;
  value?: string[];
  onChange: (value: string[]) => void;
}

export function QuestionMultiSelect({
  question,
  value,
  onChange,
}: QuestionMultiSelectProps) {
  const selected = new Set(value ?? []);

  function toggle(v: string) {
    const next = new Set(selected);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    onChange(Array.from(next).sort());
  }

  return (
    <div className="grid gap-2">
      {question.options.map((opt, j) => {
        const val = String(j);
        const isSelected = selected.has(val);
        const fieldId = `ms-${j}-${val}`;
        return (
          <Label
            key={j}
            htmlFor={fieldId}
            className={cn(
              "border-border bg-card hover:bg-accent flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-all duration-200",
              isSelected && "border-primary bg-accent ring-primary ring-1",
            )}
          >
            <Checkbox
              id={fieldId}
              checked={isSelected}
              onCheckedChange={() => toggle(val)}
              className="shrink-0"
            />
            <span className="text-sm font-normal">{opt}</span>
          </Label>
        );
      })}
    </div>
  );
}
