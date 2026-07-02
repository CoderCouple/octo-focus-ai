"use client";

import { ArrowRight, FileText, PenLine } from "lucide-react";
import { useEffect, useState } from "react";

const NOTES = [
  "onboarding is confusing",
  "3 signups drop at pricing step",
  "no one uses templates",
];

const PARAGRAPHS = [
  "Users find onboarding confusing — most describe it as a wall of dropdowns before they see any value.",
  "Three of our five test signups dropped at the pricing step, all citing surprise about seat minimums.",
  "The templates gallery is barely opened — under 4% of sessions touch it in the first week.",
];

const STEPS = NOTES.length * 2 + 3;
const STEP_MS = 1100;

export function ComposerDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS), STEP_MS);
    return () => clearTimeout(id);
  }, [step]);

  const focusedIdx = Math.floor(step / 2);
  const showFocusHighlight = step % 2 === 0 && focusedIdx < NOTES.length;
  const paragraphsVisible = Math.max(0, Math.min(PARAGRAPHS.length, Math.ceil(step / 2)));

  return (
    <div className="border-border/60 bg-card/40 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur">
      <div className="grid h-[380px] grid-cols-1 sm:grid-cols-2">
        {/* Messy source notes */}
        <div className="border-border/60 flex flex-col border-b sm:border-r sm:border-b-0">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <FileText className="size-3.5" />
            Raw notes
          </div>
          <div className="flex flex-1 flex-col gap-2 overflow-auto p-5 text-left text-sm">
            <p className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
              Interviews · Jun 28
            </p>
            {NOTES.map((n, i) => {
              const isFocus = showFocusHighlight && i === focusedIdx;
              return (
                <div
                  key={i}
                  className={`relative flex items-start gap-2 rounded-md px-2 py-1.5 transition-all duration-300 ${
                    isFocus
                      ? "bg-foreground/10 text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <span
                    className={`shrink-0 ${
                      isFocus ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    –
                  </span>
                  <span className="font-mono text-xs">{n}</span>
                  {isFocus && (
                    <ArrowRight className="text-muted-foreground animate-[fly_1s_ease-out] absolute -right-2 top-1/2 size-4 -translate-y-1/2 translate-x-4" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Composer polished output */}
        <div className="flex flex-col overflow-hidden">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center justify-between border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <span className="flex items-center gap-2">
              <PenLine className="size-3.5" />
              Composer draft
            </span>
            <span className="text-muted-foreground/80 text-[10px] normal-case tracking-normal">
              linked · 3 sources
            </span>
          </div>
          <div className="flex flex-1 flex-col gap-4 overflow-auto p-5 text-left">
            <h3 className="text-foreground text-base font-semibold">
              Onboarding — what we learned this sprint
            </h3>
            {PARAGRAPHS.map((p, i) => (
              <p
                key={i}
                className={`text-foreground/90 text-sm leading-relaxed transition-all duration-500 ${
                  i < paragraphsVisible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-2 opacity-0"
                }`}
              >
                {p}
                <sup className="text-muted-foreground ml-1 text-[10px]">
                  [{i + 1}]
                </sup>
              </p>
            ))}
            {paragraphsVisible >= PARAGRAPHS.length && (
              <div className="border-border/60 bg-background/40 text-muted-foreground mt-auto flex items-center gap-2 rounded-md border px-2 py-1.5 text-[10px]">
                <span className="bg-foreground/70 size-1.5 animate-pulse rounded-full" />
                Every sentence keeps its source. Edit a note, the draft reflows.
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`@keyframes fly { from { transform: translate(0.5rem, -50%); opacity: 0; } to { transform: translate(1rem, -50%); opacity: 1; } }`}</style>
    </div>
  );
}
