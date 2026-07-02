"use client";

import { BarChart3, Check, FileText, GitBranch, HelpCircle, Layers, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

type Mode = "quiz" | "flashcards" | "mindmap" | "infographic";

const MODES: Array<{ id: Mode; label: string; Icon: LucideIcon }> = [
  { id: "quiz", label: "Quiz", Icon: HelpCircle },
  { id: "flashcards", label: "Flashcards", Icon: Layers },
  { id: "mindmap", label: "Mindmap", Icon: GitBranch },
  { id: "infographic", label: "Infographic", Icon: BarChart3 },
];

const HOLD_MS = 3000;

export function TransformerDemo() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setIdx((i) => (i + 1) % MODES.length), HOLD_MS);
    return () => clearTimeout(id);
  }, [idx]);
  const active = MODES[idx]!;

  return (
    <div className="border-border/60 bg-card/40 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur">
      <div className="grid h-[380px] grid-cols-1 sm:grid-cols-[minmax(0,210px)_1fr]">
        {/* Source note */}
        <div className="border-border/60 flex flex-col border-b sm:border-r sm:border-b-0">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <FileText className="size-3.5" />
            Source
          </div>
          <div className="flex flex-1 flex-col gap-2 overflow-auto p-4 text-left text-xs">
            <h4 className="text-foreground text-sm font-semibold">Photosynthesis</h4>
            <p className="text-muted-foreground leading-relaxed">
              Plants convert sunlight, water, and CO₂ into glucose and oxygen. The
              light-dependent reactions happen in the thylakoid membranes; the Calvin
              cycle happens in the stroma.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Chlorophyll absorbs red and blue light most efficiently, reflecting green
              — which is why leaves appear green.
            </p>
            <div className="border-border/60 bg-background/40 text-muted-foreground mt-auto flex items-center gap-2 rounded-md border px-2 py-1.5 text-[10px]">
              <Sparkles className="size-3" />
              1 note · reshape as →
            </div>
          </div>
        </div>

        {/* Output surface with mode tabs */}
        <div className="flex flex-col overflow-hidden">
          <div className="border-border/60 flex shrink-0 items-center gap-0.5 border-b p-1">
            {MODES.map((m) => (
              <button
                type="button"
                key={m.id}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] transition-colors ${
                  m.id === active.id
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground"
                }`}
                aria-pressed={m.id === active.id}
              >
                <m.Icon className="size-3" />
                {m.label}
              </button>
            ))}
          </div>
          <div key={active.id} className="animate-[fade_400ms_ease-out] flex-1 overflow-hidden p-4 text-left">
            {active.id === "quiz" && <QuizPanel />}
            {active.id === "flashcards" && <FlashcardsPanel />}
            {active.id === "mindmap" && <MindmapPanel />}
            {active.id === "infographic" && <InfographicPanel />}
          </div>
        </div>
      </div>
      <style>{`@keyframes fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}

function QuizPanel() {
  const opts = [
    { text: "Chlorophyll", right: true },
    { text: "Hemoglobin", right: false },
    { text: "Melanin", right: false },
    { text: "Keratin", right: false },
  ];
  return (
    <div className="flex h-full flex-col gap-3">
      <p className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
        Question 1 · 6
      </p>
      <p className="text-foreground text-sm font-medium">
        Which pigment absorbs red and blue light in plants?
      </p>
      <div className="flex flex-col gap-2">
        {opts.map((opt, i) => (
          <div
            key={opt.text}
            className={`border-border/60 bg-background/60 flex items-center gap-2 rounded-md border px-3 py-2 text-xs transition-all ${
              opt.right ? "border-foreground/60" : ""
            }`}
            style={{ animation: `slide 350ms ${i * 90}ms both` }}
          >
            <span
              className={`grid size-4 shrink-0 place-items-center rounded-full border ${
                opt.right ? "border-foreground bg-foreground" : "border-border"
              }`}
            >
              {opt.right && <Check className="text-background size-2.5" strokeWidth={3} />}
            </span>
            <span className="text-foreground/90">{opt.text}</span>
          </div>
        ))}
      </div>
      <style>{`@keyframes slide { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: translateX(0); } }`}</style>
    </div>
  );
}

function FlashcardsPanel() {
  return (
    <div className="flex h-full items-center justify-center gap-3">
      <FlashCard
        front="Where does the Calvin cycle happen?"
        back="In the stroma of the chloroplast."
        delay={0}
      />
      <FlashCard
        front="Why do leaves look green?"
        back="Chlorophyll reflects green light."
        delay={800}
        muted
      />
      <style>{`
        @keyframes flip { 0% { transform: rotateY(0deg); } 45% { transform: rotateY(180deg); } 100% { transform: rotateY(180deg); } }
      `}</style>
    </div>
  );
}

function FlashCard({
  front,
  back,
  delay,
  muted,
}: {
  front: string;
  back: string;
  delay: number;
  muted?: boolean;
}) {
  return (
    <div
      className={`relative aspect-[3/4] w-32 [perspective:800px] ${muted ? "opacity-60" : ""}`}
    >
      <div
        className="relative h-full w-full [transform-style:preserve-3d]"
        style={{ animation: `flip 2400ms ${delay}ms ease-in-out infinite alternate` }}
      >
        <div className="border-border/60 bg-background/70 absolute inset-0 flex items-center justify-center rounded-xl border p-3 text-center text-[11px] font-medium [backface-visibility:hidden]">
          {front}
        </div>
        <div className="border-border bg-foreground text-background absolute inset-0 flex items-center justify-center rounded-xl border p-3 text-center text-[11px] font-medium [backface-visibility:hidden] [transform:rotateY(180deg)]">
          {back}
        </div>
      </div>
    </div>
  );
}

function MindmapPanel() {
  const branches = [
    { angle: -140, label: "Sunlight" },
    { angle: -70, label: "Water" },
    { angle: 0, label: "CO₂" },
    { angle: 70, label: "Glucose" },
    { angle: 140, label: "Oxygen" },
  ];
  const cx = 220;
  const cy = 130;
  const r = 90;
  return (
    <svg viewBox="0 0 440 260" className="h-full w-full" style={{ color: "var(--foreground)" }}>
      {branches.map((b, i) => {
        const rad = (b.angle * Math.PI) / 180;
        const x2 = cx + Math.cos(rad) * r;
        const y2 = cy + Math.sin(rad) * r;
        return (
          <g key={b.label} style={{ animation: `sprout 400ms ${300 + i * 120}ms both` }}>
            <line
              x1={cx}
              y1={cy}
              x2={x2}
              y2={y2}
              stroke="currentColor"
              strokeWidth={1}
              opacity={0.5}
            />
            <rect
              x={x2 - 34}
              y={y2 - 11}
              width={68}
              height={22}
              rx={6}
              fill="var(--card)"
              stroke="currentColor"
              strokeWidth={1}
              opacity={0.95}
            />
            <text
              x={x2}
              y={y2 + 4}
              textAnchor="middle"
              fontSize={10}
              fill="currentColor"
              fontWeight={500}
            >
              {b.label}
            </text>
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={30} fill="var(--foreground)" opacity={0.9} />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fontSize={11}
        fill="var(--background)"
        fontWeight={600}
      >
        Photo
      </text>
      <style>{`@keyframes sprout { from { opacity: 0; transform: scale(0.9); transform-origin: ${cx}px ${cy}px; } to { opacity: 1; transform: scale(1); } }`}</style>
    </svg>
  );
}

function InfographicPanel() {
  const stats = [
    { label: "Sunlight → glucose efficiency", value: "3–6%", bar: 40 },
    { label: "Global O₂ produced (yr)", value: "260 Gt", bar: 88 },
    { label: "CO₂ absorbed (yr)", value: "440 Gt", bar: 96 },
  ];
  return (
    <div className="flex h-full flex-col gap-3">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className="border-border/60 bg-background/60 rounded-lg border p-3"
          style={{ animation: `rise 400ms ${i * 120}ms both` }}
        >
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
              {s.label}
            </span>
            <span className="text-foreground text-lg font-semibold">{s.value}</span>
          </div>
          <div className="bg-muted/60 h-1.5 overflow-hidden rounded-full">
            <div
              className="bg-foreground h-full rounded-full"
              style={{
                width: `${s.bar}%`,
                animation: `grow 700ms ${i * 120 + 150}ms ease-out both`,
              }}
            />
          </div>
        </div>
      ))}
      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes grow { from { width: 0%; } }
      `}</style>
    </div>
  );
}
