import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SectionViewTracker } from "@/components/analytics/section-view-tracker";
import { EVENTS } from "@/lib/analytics/events";
import { Orb } from "./orb";

interface Combo {
  a: { Icon: LucideIcon; label: string };
  b: { Icon: LucideIcon; label: string };
  glyph: "plus" | "arrow";
}

interface UseCaseSectionProps {
  id: string;
  combo: Combo;
  orbIcon: LucideIcon;
  title: string;
  body: string;
  demo: ReactNode;
  reversed?: boolean;
}

export function UseCaseSection({
  id,
  combo,
  orbIcon,
  title,
  body,
  demo,
  reversed,
}: UseCaseSectionProps) {
  const { a, b, glyph } = combo;
  return (
    <SectionViewTracker
      event={EVENTS.LANDING_USE_CASE_VIEW}
      eventProps={{ use_case: id }}
    >
      <section
        id={id}
        className="relative flex min-h-svh items-center overflow-hidden px-4 py-20 md:px-10 md:py-28 scroll-mt-16"
      >
        <div
          className={`mx-auto grid w-full max-w-6xl items-center gap-12 lg:gap-20 ${
            reversed
              ? "lg:grid-cols-[1fr_minmax(0,560px)]"
              : "lg:grid-cols-[minmax(0,560px)_1fr]"
          }`}
        >
          <div
            className={`relative flex max-w-xl flex-col items-start gap-5 ${
              reversed ? "lg:order-2" : ""
            }`}
          >
            <div className="relative -my-6 lg:hidden">
              <Orb Icon={orbIcon} size={110} ripples={4} />
            </div>
            <ComboEyebrow a={a} b={b} glyph={glyph} />
            <h2 className="text-foreground text-3xl leading-tight font-medium tracking-tight whitespace-pre-line md:text-5xl">
              {title}
            </h2>
            <p className="text-muted-foreground text-base md:text-lg">{body}</p>
          </div>

          <div className={`relative w-full ${reversed ? "lg:order-1" : ""}`}>
            <div className="pointer-events-none absolute -inset-12 hidden items-center justify-center lg:flex">
              <Orb Icon={orbIcon} size={200} ripples={5} />
            </div>
            <div className="relative">{demo}</div>
          </div>
        </div>
      </section>
    </SectionViewTracker>
  );
}

function ComboEyebrow({ a, b, glyph }: Combo) {
  return (
    <div className="text-muted-foreground inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase">
      <div className="border-border/60 bg-card/60 inline-flex items-center gap-1.5 rounded-md border px-2 py-1">
        <a.Icon className="size-3" strokeWidth={1.75} />
        <span>{a.label}</span>
      </div>
      <span className="font-mono normal-case" aria-hidden>
        {glyph === "plus" ? "+" : "→"}
      </span>
      <div className="border-border/60 bg-card/60 inline-flex items-center gap-1.5 rounded-md border px-2 py-1">
        <b.Icon className="size-3" strokeWidth={1.75} />
        <span>{b.label}</span>
      </div>
    </div>
  );
}
