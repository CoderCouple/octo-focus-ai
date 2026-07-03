"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { QuizQuestion } from "@/features/transformer";

export interface QuestionMatchProps {
  question: Extract<QuizQuestion, { type: "MATCH_THE_FOLLOWING" }>;
  value?: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}

export function QuestionMatch({ question, value, onChange }: QuestionMatchProps) {
  const map = value ?? {};

  function setPair(leftId: string, rightId: string) {
    onChange({ ...map, [leftId]: rightId });
  }

  return (
    <div className="grid gap-2">
      {question.leftItems.map((li) => (
        <div
          key={li.id}
          className="border-border bg-card flex items-center gap-3 rounded-xl border p-4"
        >
          <div className="flex-1">
            <p className="text-sm font-medium">{li.label}</p>
          </div>
          <div className="text-muted-foreground shrink-0 text-lg">→</div>
          <div className="flex-1">
            <Select value={map[li.id] ?? ""} onValueChange={(v) => setPair(li.id, v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pick a match" />
              </SelectTrigger>
              <SelectContent>
                {question.rightItems.map((ri) => (
                  <SelectItem key={ri.id} value={ri.id}>
                    {ri.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ))}
    </div>
  );
}
