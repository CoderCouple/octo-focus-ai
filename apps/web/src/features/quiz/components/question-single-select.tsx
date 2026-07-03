"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type { QuizQuestion } from "@/features/transformer";

export interface QuestionSingleSelectProps {
  question: Extract<QuizQuestion, { type: "SINGLE_SELECT" }>;
  value?: string;
  onChange: (value: string) => void;
}

export function QuestionSingleSelect({
  question,
  value,
  onChange,
}: QuestionSingleSelectProps) {
  return (
    <RadioGroup value={value ?? ""} onValueChange={onChange} className="grid gap-2">
      {question.options.map((opt, j) => {
        const val = String(j);
        const selected = value === val;
        const fieldId = `opt-${j}-${val}`;
        return (
          <Label
            key={j}
            htmlFor={fieldId}
            className={cn(
              "border-border bg-card hover:bg-accent flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-all duration-200",
              selected && "border-primary bg-accent ring-primary ring-1",
            )}
          >
            <RadioGroupItem id={fieldId} value={val} className="sr-only" />
            <span
              className={cn(
                "text-muted-foreground grid size-6 shrink-0 place-items-center rounded-full border text-xs font-medium",
                selected && "border-foreground bg-foreground text-background",
              )}
              aria-hidden
            >
              {String.fromCharCode(65 + j)}
            </span>
            <span className="text-sm font-normal">{opt}</span>
          </Label>
        );
      })}
    </RadioGroup>
  );
}
