"use client";

import { CheckSquare, FileText, Mic, Users } from "lucide-react";
import { useEffect, useState } from "react";

interface Line {
  speaker: string;
  text: string;
}

const TRANSCRIPT: Line[] = [
  { speaker: "Sarah", text: "Let's ship v2 by end of Q3." },
  { speaker: "Kai", text: "Docs need a refresh before then." },
  { speaker: "Sarah", text: "I'll own the migration script." },
  { speaker: "Kai", text: "I'll take docs, due July 20." },
];

const DECISIONS = ["Ship v2 by end of Q3"];
const ACTIONS = [
  { who: "Sarah", what: "Migration script" },
  { who: "Kai", what: "Docs refresh · Jul 20" },
];

const STEPS = 12;
const STEP_MS = 850;

export function MeetingsDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS), STEP_MS);
    return () => clearTimeout(id);
  }, [step]);

  const visibleLines = Math.min(TRANSCRIPT.length, Math.max(0, step - 1));
  const showSummary = step >= 6;
  const visibleDecisions = Math.max(0, Math.min(DECISIONS.length, step - 6));
  const visibleActions = Math.max(0, Math.min(ACTIONS.length, step - 8));
  const seconds = Math.min(84, step * 8);
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="border-border/60 bg-card/40 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur">
      <div className="grid h-[380px] grid-cols-1 sm:grid-cols-2">
        {/* Recording + transcript */}
        <div className="border-border/60 flex flex-col border-b sm:border-r sm:border-b-0">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center justify-between border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <span className="flex items-center gap-2">
              <Mic className="size-3.5" />
              Meeting · live
            </span>
            <span className="font-mono">
              {mm}:{ss}
            </span>
          </div>
          <div className="border-border/60 flex shrink-0 items-center gap-2 border-b px-4 py-3">
            <span className="bg-destructive relative flex size-2 rounded-full">
              <span className="bg-destructive absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" />
            </span>
            <Waveform />
          </div>
          <div className="flex flex-1 flex-col gap-2 overflow-hidden p-4 text-left text-xs">
            {TRANSCRIPT.map((line, i) => (
              <div
                key={i}
                className={`flex gap-2 transition-all duration-400 ${
                  i < visibleLines
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0"
                }`}
              >
                <span className="text-muted-foreground w-10 shrink-0 font-medium">
                  {line.speaker}
                </span>
                <span className="text-foreground/90 flex-1">{line.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Structured notes */}
        <div className="flex flex-col overflow-hidden">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <FileText className="size-3.5" />
            Auto-notes
          </div>
          <div className="flex flex-1 flex-col gap-4 overflow-hidden p-5 text-left">
            <SummaryBlock
              Icon={Users}
              title="Attendees"
              show={showSummary}
              chips={["Sarah", "Kai"]}
            />
            <div
              className={`flex flex-col gap-1.5 transition-opacity duration-400 ${
                showSummary ? "opacity-100" : "opacity-0"
              }`}
            >
              <div className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-medium tracking-wider uppercase">
                <CheckSquare className="size-3" />
                Decisions
              </div>
              {DECISIONS.map((d, i) => (
                <div
                  key={i}
                  className={`text-foreground/90 flex items-start gap-1.5 text-xs transition-all duration-400 ${
                    i < visibleDecisions
                      ? "translate-y-0 opacity-100"
                      : "translate-y-1 opacity-0"
                  }`}
                >
                  <span className="text-muted-foreground">•</span>
                  {d}
                </div>
              ))}
            </div>
            <div
              className={`flex flex-col gap-1.5 transition-opacity duration-400 ${
                showSummary ? "opacity-100" : "opacity-0"
              }`}
            >
              <div className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-medium tracking-wider uppercase">
                <CheckSquare className="size-3" />
                Action items
              </div>
              {ACTIONS.map((a, i) => (
                <div
                  key={i}
                  className={`border-border/60 bg-background/60 flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-all duration-400 ${
                    i < visibleActions
                      ? "translate-y-0 opacity-100"
                      : "translate-y-1 opacity-0"
                  }`}
                >
                  <span className="border-border grid size-4 shrink-0 place-items-center rounded border">
                    <span className="bg-foreground/70 size-1.5 rounded-sm" />
                  </span>
                  <span className="text-foreground/90 flex-1">{a.what}</span>
                  <span className="text-muted-foreground border-border/60 rounded-full border px-1.5 text-[10px]">
                    @{a.who}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const WAVE_HEIGHTS: number[] = (() => {
  let s = 0x91d3;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  return Array.from({ length: 40 }, (_, i) =>
    Math.round((20 + Math.sin(i * 0.6) * 12 + next() * 10) * 100) / 100,
  );
})();

function Waveform() {
  return (
    <div className="flex flex-1 items-center gap-0.5">
      {WAVE_HEIGHTS.map((h, i) => (
        <span
          key={i}
          className="bg-foreground/70 w-0.5 rounded-full"
          style={{
            height: `${h}%`,
            animation: `wave 1.2s ease-in-out ${i * 40}ms infinite alternate`,
          }}
        />
      ))}
      <style>{`@keyframes wave { from { transform: scaleY(0.4); } to { transform: scaleY(1.2); } }`}</style>
    </div>
  );
}

function SummaryBlock({
  Icon,
  title,
  chips,
  show,
}: {
  Icon: typeof Users;
  title: string;
  chips: string[];
  show: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-1.5 transition-opacity duration-400 ${
        show ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-medium tracking-wider uppercase">
        <Icon className="size-3" />
        {title}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <span
            key={c}
            className="border-border/60 bg-background/60 text-foreground/90 rounded-full border px-2 py-0.5 text-[11px]"
          >
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}
