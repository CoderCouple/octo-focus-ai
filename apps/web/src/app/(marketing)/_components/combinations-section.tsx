import {
  Blocks,
  FileText,
  LayoutGrid,
  Mic,
  PenLine,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface Combo {
  href: string;
  a: { Icon: LucideIcon; label: string };
  b: { Icon: LucideIcon; label: string };
  glyph: "plus" | "arrow";
  title: string;
  body: string;
  tags?: string[];
  extra?: ReactNode;
}

const COMBOS: Combo[] = [
  {
    href: "#use-case-split-view",
    a: { Icon: FileText, label: "Notes" },
    b: { Icon: LayoutGrid, label: "Canvas" },
    glyph: "plus",
    title: "Split-view: think and sketch at once",
    body: "Prose on the left, canvas on the right — either side can drive. Reference a shape from your notes, jump straight to it.",
  },
  {
    href: "#use-case-dsl",
    a: { Icon: Terminal, label: "DSL" },
    b: { Icon: LayoutGrid, label: "Canvas" },
    glyph: "arrow",
    title: "Diagram as code",
    body: "Write A > B and the canvas draws itself. Rename a node, links follow. Diff your architecture the way you diff code.",
  },
  {
    href: "#use-case-components",
    a: { Icon: FileText, label: "Notes" },
    b: { Icon: Blocks, label: "Components" },
    glyph: "plus",
    title: "Live components, embedded anywhere",
    body: "Build a chart, table, or embed once. Drop it into any note. Edit the component, every note picks it up.",
  },
  {
    href: "#use-case-meetings",
    a: { Icon: Mic, label: "Meetings" },
    b: { Icon: FileText, label: "Notes" },
    glyph: "arrow",
    title: "Meetings that become notes",
    body: "Record, transcribe, extract decisions. Talking points roll into structured notes so nothing lives only in the audio graveyard.",
  },
  {
    href: "#use-case-composer",
    a: { Icon: FileText, label: "Notes" },
    b: { Icon: PenLine, label: "Composer" },
    glyph: "plus",
    title: "Drafts alongside source",
    body: "Sketch messy in notes, refine long-form in the composer. Both stay linked so a revision never loses its source thought.",
  },
  {
    href: "#use-case-transformer",
    a: { Icon: FileText, label: "Notes" },
    b: { Icon: Sparkles, label: "Transformer" },
    glyph: "arrow",
    title: "One note, any shape",
    body: "Point at a note. Pick an output. The Transformer reshapes your knowledge for whoever's reading it.",
    tags: ["Quiz", "Flashcards", "Mindmap", "Infographic"],
  },
];

export function CombinationsSection() {
  return (
    <section id="use-cases" className="relative px-4 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col items-center gap-3 text-center md:mb-16">
          <span className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
            Use cases
          </span>
          <h2 className="text-foreground max-w-3xl text-2xl leading-tight font-medium tracking-tight md:text-4xl">
            What people use OctoFocusAI for.
          </h2>
          <p className="text-muted-foreground max-w-xl text-base">
            Six surfaces, one workspace. The real product isn't any single tool — it's
            what you build when you combine them.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {COMBOS.map((combo) => (
            <ComboCard key={combo.title} combo={combo} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ComboCard({ combo }: { combo: Combo }) {
  const { href, a, b, glyph, title, body, tags } = combo;
  return (
    <a
      href={href}
      className="border-border/60 bg-card/40 hover:border-border focus-visible:ring-ring focus-visible:ring-offset-background group relative flex flex-col gap-4 rounded-2xl border p-6 backdrop-blur transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <div className="flex items-center gap-2">
        <IconChip Icon={a.Icon} label={a.label} />
        <Glyph kind={glyph} />
        <IconChip Icon={b.Icon} label={b.label} />
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-foreground text-base font-medium tracking-tight">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">{body}</p>
      </div>
      {tags && tags.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="border-border/60 text-muted-foreground rounded-md border px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
      <div className="text-muted-foreground group-hover:text-foreground mt-1 inline-flex items-center gap-1 text-xs font-medium transition-colors">
        See it in action
        <span aria-hidden>→</span>
      </div>
    </a>
  );
}

function IconChip({ Icon, label }: { Icon: LucideIcon; label: string }) {
  return (
    <div className="border-border/60 bg-background/60 text-foreground inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium">
      <Icon className="size-3.5" strokeWidth={1.75} />
      {label}
    </div>
  );
}

function Glyph({ kind }: { kind: "plus" | "arrow" }) {
  return (
    <span
      className="text-muted-foreground font-mono text-xs select-none"
      aria-hidden
    >
      {kind === "plus" ? "+" : "→"}
    </span>
  );
}
