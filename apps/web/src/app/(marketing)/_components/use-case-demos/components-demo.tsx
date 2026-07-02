"use client";

import { BarChart3, Blocks, FileText, Search, Table2, Video } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

interface MenuItem {
  Icon: LucideIcon;
  label: string;
  hint: string;
}

const MENU: MenuItem[] = [
  { Icon: BarChart3, label: "chart", hint: "Live chart from a query" },
  { Icon: Table2, label: "table", hint: "Sortable data table" },
  { Icon: Video, label: "embed", hint: "Loom / YouTube / Figma" },
];

const BARS = [58, 74, 42, 88, 63, 71];

const STEPS = 10;
const STEP_MS = 850;

export function ComponentsDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS), STEP_MS);
    return () => clearTimeout(id);
  }, [step]);

  const typed = "chart".slice(0, Math.max(0, Math.min(5, step - 1)));
  const showMenu = step >= 1 && step <= 5;
  const selectedIdx = step >= 4 ? 0 : -1;
  const showChart = step >= 6;
  const showSecondNote = step >= 8;

  return (
    <div className="border-border/60 bg-card/40 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur">
      <div className="grid h-[380px] grid-cols-1 sm:grid-cols-[1.2fr_1fr]">
        {/* Primary note with slash menu */}
        <div className="border-border/60 relative flex flex-col overflow-hidden border-b sm:border-r sm:border-b-0">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <FileText className="size-3.5" />
            Q3 report
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5 text-left">
            <h3 className="text-foreground text-base font-semibold">Signups</h3>
            <p className="text-muted-foreground text-sm">
              Weekly signups accelerated after the API launch on the 12th.
            </p>

            {/* Live chart component embedded */}
            <div
              className={`border-border/60 bg-background/60 relative rounded-xl border p-3 transition-all duration-500 ${
                showChart
                  ? "translate-y-0 opacity-100"
                  : "pointer-events-none -translate-y-1 opacity-0"
              }`}
            >
              <div className="text-muted-foreground mb-2 flex items-center justify-between text-[10px] font-medium tracking-wider uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="size-3" />
                  chart · live
                </span>
                <span className="bg-foreground/70 size-1.5 animate-pulse rounded-full" />
              </div>
              <div className="flex h-20 items-end gap-1.5">
                {BARS.map((h, i) => (
                  <div
                    key={i}
                    className="bg-foreground flex-1 rounded-sm"
                    style={{
                      height: showChart ? `${h}%` : "8%",
                      transition: `height 700ms ${i * 60}ms ease-out`,
                      opacity: 0.85,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Slash line with cursor */}
            <div className="text-foreground/90 flex items-center gap-1 font-mono text-sm">
              <span className="text-muted-foreground">/</span>
              <span>{typed}</span>
              {step >= 1 && step < 6 && (
                <span className="bg-foreground inline-block h-4 w-0.5 animate-pulse" />
              )}
            </div>

            {/* Slash menu popup */}
            {showMenu && (
              <div className="border-border bg-background absolute z-10 mt-40 flex w-56 flex-col gap-0.5 rounded-lg border p-1 shadow-2xl">
                <div className="text-muted-foreground flex items-center gap-2 border-b px-2 py-1.5 text-[10px] font-medium tracking-wider uppercase">
                  <Search className="size-3" />
                  Components
                </div>
                {MENU.map((item, i) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs ${
                      i === selectedIdx
                        ? "bg-accent text-accent-foreground"
                        : "text-foreground/80"
                    }`}
                  >
                    <item.Icon className="size-3.5" />
                    <span className="font-medium">{item.label}</span>
                    <span className="text-muted-foreground ml-auto text-[10px]">
                      {item.hint}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Same component embedded in second note */}
        <div className="flex flex-col overflow-hidden">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <FileText className="size-3.5" />
            Board deck
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5 text-left">
            <p className="text-foreground text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Growth · slide 4
            </p>
            <p className="text-muted-foreground text-xs">
              Same component, different note. Edit once — updates everywhere.
            </p>

            <div
              className={`border-border/60 bg-background/60 relative rounded-xl border p-3 transition-all duration-500 ${
                showSecondNote
                  ? "translate-y-0 opacity-100"
                  : "translate-y-2 opacity-0"
              }`}
            >
              <div className="text-muted-foreground mb-2 flex items-center justify-between text-[10px] font-medium tracking-wider uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Blocks className="size-3" />
                  chart · shared
                </span>
              </div>
              <div className="flex h-16 items-end gap-1.5">
                {BARS.map((h, i) => (
                  <div
                    key={i}
                    className="bg-foreground flex-1 rounded-sm"
                    style={{
                      height: showSecondNote ? `${h}%` : "8%",
                      transition: `height 700ms ${i * 60}ms ease-out`,
                      opacity: 0.85,
                    }}
                  />
                ))}
              </div>
            </div>

            {showSecondNote && (
              <div className="border-border/60 bg-background/40 text-muted-foreground mt-1 flex items-center gap-2 rounded-md border px-2 py-1.5 text-[10px]">
                <span className="bg-foreground/70 size-1.5 animate-pulse rounded-full" />
                Sync from Q3 report · 2 notes
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
