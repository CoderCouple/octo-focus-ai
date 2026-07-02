"use client";

import { FileText, LayoutGrid } from "lucide-react";
import { useEffect, useState } from "react";

const NOTES = [
  "The auth service verifies the JWT",
  "then hands off to the API gateway",
  "which fans out to the write DB",
  "and the read replica for queries",
];

const NODES = [
  { id: "auth", label: "Auth", x: 20, y: 90 },
  { id: "gw", label: "Gateway", x: 170, y: 90 },
  { id: "db", label: "Write DB", x: 320, y: 40 },
  { id: "read", label: "Read Replica", x: 320, y: 140 },
];

const EDGES: Array<[string, string, string]> = [
  ["auth", "gw", "JWT"],
  ["gw", "db", "write"],
  ["gw", "read", "read"],
];

const NODE_W = 100;
const NODE_H = 36;

const STEPS = 12;
const STEP_MS = 900;

export function SplitViewDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS), STEP_MS);
    return () => clearTimeout(id);
  }, [step]);

  const visibleLines = Math.min(NOTES.length, step);
  const visibleNodes = Math.max(0, Math.min(NODES.length, step - 3));
  const visibleEdges = Math.max(0, Math.min(EDGES.length, step - 4));
  const highlightIds: string[] =
    step === 9 ? ["auth", "gw"] :
    step === 10 ? ["gw", "db"] :
    step === 11 ? ["gw", "read"] : [];

  return (
    <div className="border-border/60 bg-card/40 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur">
      <div className="grid h-[380px] grid-cols-1 sm:grid-cols-2">
        <Pane Icon={FileText} label="Notes" side="left">
          <div className="flex flex-col gap-2 p-5 text-left">
            {NOTES.map((line, i) => (
              <p
                key={i}
                className={`text-sm transition-all duration-500 ${
                  i < visibleLines ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
                } ${
                  highlightIds.length && i === visibleLines - 1
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                <span className="text-muted-foreground mr-2">›</span>
                {line}
                {i === visibleLines - 1 && (
                  <span className="bg-foreground ml-1 inline-block h-3 w-0.5 animate-pulse align-middle" />
                )}
              </p>
            ))}
          </div>
        </Pane>
        <Pane Icon={LayoutGrid} label="Canvas" side="right">
          <div className="grid h-full place-items-center p-3">
            <svg
              viewBox="0 0 460 200"
              className="block h-full w-full"
              preserveAspectRatio="xMidYMid meet"
              style={{ color: "var(--foreground)" }}
            >
              <defs>
                <marker
                  id="sv-arrow"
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
                const from = NODES.find((n) => n.id === edge[0]);
                const to = NODES.find((n) => n.id === edge[1]);
                if (!from || !to) return null;
                const active =
                  highlightIds.includes(edge[0]) && highlightIds.includes(edge[1]);
                return (
                  <g
                    key={`${edge[0]}-${edge[1]}`}
                    style={{
                      opacity: i < visibleEdges ? (active ? 1 : 0.6) : 0,
                      transition: "opacity 400ms",
                    }}
                  >
                    <line
                      x1={from.x + NODE_W}
                      y1={from.y + NODE_H / 2}
                      x2={to.x}
                      y2={to.y + NODE_H / 2}
                      stroke="currentColor"
                      strokeWidth={active ? 1.75 : 1.1}
                      markerEnd="url(#sv-arrow)"
                    />
                    <text
                      x={(from.x + NODE_W + to.x) / 2}
                      y={(from.y + to.y + NODE_H) / 2 - 4}
                      textAnchor="middle"
                      fontSize={9}
                      fill="currentColor"
                      opacity={0.6}
                    >
                      {edge[2]}
                    </text>
                  </g>
                );
              })}
              {NODES.map((node, i) => {
                const shown = i < visibleNodes;
                const active = highlightIds.includes(node.id);
                return (
                  <g
                    key={node.id}
                    style={{
                      opacity: shown ? 1 : 0,
                      transform: shown ? "scale(1)" : "scale(0.85)",
                      transformOrigin: `${node.x + NODE_W / 2}px ${node.y + NODE_H / 2}px`,
                      transition: "opacity 400ms, transform 400ms",
                    }}
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width={NODE_W}
                      height={NODE_H}
                      rx={8}
                      fill="var(--card)"
                      stroke="currentColor"
                      strokeWidth={active ? 2 : 1.1}
                      opacity={active ? 1 : 0.95}
                    />
                    <text
                      x={node.x + NODE_W / 2}
                      y={node.y + NODE_H / 2 + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={active ? 700 : 500}
                      fill="currentColor"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </Pane>
      </div>
    </div>
  );
}

function Pane({
  Icon,
  label,
  side,
  children,
}: {
  Icon: typeof FileText;
  label: string;
  side: "left" | "right";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex flex-col overflow-hidden ${
        side === "left" ? "border-border/60 border-b sm:border-r sm:border-b-0" : ""
      }`}
    >
      <div className="text-muted-foreground border-border/60 flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[11px] font-medium tracking-wider uppercase">
        <Icon className="size-3.5" />
        {label}
      </div>
      <div className="flex-1 overflow-hidden">{children}</div>
    </div>
  );
}
