"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type { QuizQuestion } from "@/features/transformer";

export interface QuestionTrueFalseProps {
  question: Extract<QuizQuestion, { type: "TRUE_FALSE" }>;
  value?: string;
  onChange: (value: string) => void;
}

export function QuestionTrueFalse({ question, value, onChange }: QuestionTrueFalseProps) {
  void question; // no per-question customization; component uses fixed options
  return (
    <RadioGroup value={value ?? ""} onValueChange={onChange} className="grid grid-cols-2 gap-2">
      {(["true", "false"] as const).map((v) => {
        const selected = value === v;
        const fieldId = `tf-${v}`;
        const label = v === "true" ? "True" : "False";
        return (
          <Label
            key={v}
            htmlFor={fieldId}
            className={cn(
              "border-border bg-card hover:bg-accent flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-6 text-center text-sm font-medium transition-all duration-200",
              selected && "border-primary bg-accent ring-primary ring-1",
            )}
          >
            <RadioGroupItem id={fieldId} value={v} className="sr-only" />
            {label}
          </Label>
        );
      })}
    </RadioGroup>
  );
}
