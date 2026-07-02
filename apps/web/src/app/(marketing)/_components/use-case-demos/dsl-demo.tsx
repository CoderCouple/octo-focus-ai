"use client";

import { LayoutGrid, Terminal } from "lucide-react";
import { useEffect, useState } from "react";

const DSL_LINES = [
  "User > Api : HTTP",
  "Api > Queue : job",
  "Queue > Worker : pop",
  "Worker > Store : write",
];

interface Node {
  id: string;
  label: string;
  x: number;
  y: number;
}

const NODES: Node[] = [
  { id: "User", label: "User", x: 20, y: 20 },
  { id: "Api", label: "Api", x: 170, y: 20 },
  { id: "Queue", label: "Queue", x: 320, y: 20 },
  { id: "Worker", label: "Worker", x: 320, y: 100 },
  { id: "Store", label: "Store", x: 170, y: 100 },
];

const EDGES: Array<{ from: string; to: string; label: string }> = [
  { from: "User", to: "Api", label: "HTTP" },
  { from: "Api", to: "Queue", label: "job" },
  { from: "Queue", to: "Worker", label: "pop" },
  { from: "Worker", to: "Store", label: "write" },
];

const NODE_W = 90;
const NODE_H = 34;
const TOTAL_STEPS = DSL_LINES.length + 2;
const STEP_MS = 1000;

export function DslDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setStep((s) => (s + 1) % TOTAL_STEPS), STEP_MS);
    return () => clearTimeout(id);
  }, [step]);

  const visibleLines = Math.min(DSL_LINES.length, step);
  const nodeSet = new Set<string>();
  for (let i = 0; i < visibleLines; i++) {
    const line = DSL_LINES[i]!;
    const parts = line.split(">").map((s) => s.trim().split(":")[0]!.trim());
    parts.forEach((p) => nodeSet.add(p));
  }
  const visibleEdges = visibleLines;

  return (
    <div className="border-border/60 bg-card/40 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur">
      <div className="grid h-[380px] grid-cols-1 sm:grid-cols-[minmax(0,240px)_1fr]">
        {/* DSL editor */}
        <div className="border-border/60 flex flex-col border-b sm:border-r sm:border-b-0">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <Terminal className="size-3.5" />
            DSL
          </div>
          <div className="bg-background/40 flex flex-1 flex-col gap-1 p-4 font-mono text-xs">
            {DSL_LINES.map((line, i) => {
              const isTyping = i === visibleLines - 1;
              return (
                <div
                  key={i}
                  className={`flex items-center gap-2 transition-opacity duration-300 ${
                    i < visibleLines ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <span className="text-muted-foreground select-none">{i + 1}</span>
                  <span className="text-foreground">{line}</span>
                  {isTyping && (
                    <span className="bg-foreground ml-0.5 inline-block h-3 w-0.5 animate-pulse" />
                  )}
                </div>
              );
            })}
            {visibleLines >= DSL_LINES.length && (
              <div className="text-muted-foreground/70 mt-2 flex items-center gap-2 text-[10px]">
                <span className="bg-foreground/60 size-1.5 animate-pulse rounded-full" />
                canvas synced
              </div>
            )}
          </div>
        </div>

        {/* Canvas output */}
        <div className="flex flex-col">
          <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
            <LayoutGrid className="size-3.5" />
            Canvas
          </div>
          <div className="grid flex-1 place-items-center p-3">
            <svg
              viewBox="0 0 460 160"
              className="block h-full w-full"
              preserveAspectRatio="xMidYMid meet"
              style={{ color: "var(--foreground)" }}
            >
              <defs>
                <marker
                  id="dsl-arrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
                </marker>
              </defs>
              {EDGES.map((edge, i) => {
                if (i >= visibleEdges) return null;
                const from = NODES.find((n) => n.id === edge.from);
                const to = NODES.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const goesDown = to.y > from.y;
                const goesUp = to.y < from.y;
                let x1 = from.x + NODE_W / 2;
                let y1 = from.y + NODE_H / 2;
                let x2 = to.x + NODE_W / 2;
                let y2 = to.y + NODE_H / 2;
                if (from.y === to.y) {
                  x1 = from.x + NODE_W;
                  x2 = to.x;
                } else if (goesDown || goesUp) {
                  // vertical
                }
                return (
                  <g
                    key={`${edge.from}-${edge.to}`}
                    style={{ opacity: 0.85, transition: "opacity 300ms" }}
                  >
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeWidth={1.1}
                      markerEnd="url(#dsl-arrow)"
                    />
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 4}
                      textAnchor="middle"
                      fontSize={9}
                      fill="currentColor"
                      opacity={0.7}
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}
              {NODES.map((node) => {
                const shown = nodeSet.has(node.id);
                return (
                  <g
                    key={node.id}
                    style={{
                      opacity: shown ? 1 : 0,
                      transform: shown ? "scale(1)" : "scale(0.85)",
                      transformOrigin: `${node.x + NODE_W / 2}px ${node.y + NODE_H / 2}px`,
                      transition: "opacity 300ms, transform 300ms",
                    }}
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width={NODE_W}
                      height={NODE_H}
                      rx={7}
                      fill="var(--card)"
                      stroke="currentColor"
                      strokeWidth={1.1}
                    />
                    <text
                      x={node.x + NODE_W / 2}
                      y={node.y + NODE_H / 2 + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={500}
                      fill="currentColor"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
