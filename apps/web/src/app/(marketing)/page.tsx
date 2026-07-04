import {
  ArrowRight,
  Blocks,
  Bot,
  FileText,
  Focus,
  LayoutGrid,
  Mic,
  PenLine,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { Button } from "@/components/ui/button";
import { EVENTS } from "@/lib/analytics/events";
import { AuthBackdrop } from "@/features/auth";
import { CombinationsSection } from "./_components/combinations-section";
import { FAQSection } from "./_components/faq-section";
import { HeroSplitDemo } from "./_components/hero-split-demo";
import { Orb } from "./_components/orb";
import { UseCaseSection } from "./_components/use-case-section";
import { ComponentsDemo } from "./_components/use-case-demos/components-demo";
import { ComposerDemo } from "./_components/use-case-demos/composer-demo";
import { DslDemo } from "./_components/use-case-demos/dsl-demo";
import { MeetingsDemo } from "./_components/use-case-demos/meetings-demo";
import { SplitViewDemo } from "./_components/use-case-demos/split-view-demo";
import { TransformerDemo } from "./_components/use-case-demos/transformer-demo";
import { WaitlistSection } from "./_components/waitlist-section";

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative flex min-h-svh flex-col items-center overflow-hidden px-4 pt-24 pb-12 text-center md:px-10 md:pt-28 md:pb-16">
        <AuthBackdrop showOrb={false} />
        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center gap-6 md:gap-8">
          <TrackedLink
            href="/signup"
            event={EVENTS.LANDING_CTA_CLICK}
            eventProps={{ location: "hero_pill", href: "/signup", label: "beta_access" }}
            className="border-border/60 bg-card/40 text-muted-foreground hover:text-foreground hover:border-border inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs backdrop-blur transition-colors"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="bg-foreground absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" />
              <span className="bg-foreground relative inline-flex h-1.5 w-1.5 rounded-full" />
            </span>
            Now in private beta — request access
            <ArrowRight className="size-3" />
          </TrackedLink>
          <h1 className="text-foreground text-3xl leading-[1.1] font-medium tracking-tight sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl">
            <span className="block whitespace-nowrap">The AI workspace for</span>
            <span className="mt-2 inline-flex items-center justify-center gap-x-2 whitespace-nowrap sm:gap-x-2.5 md:gap-x-3 lg:gap-x-4">
              <Users
                className="size-6 sm:size-7 md:size-9 lg:size-11 xl:size-14"
                strokeWidth={1.5}
                aria-hidden
              />
              Humans
              <span className="text-muted-foreground">and</span>
              <Bot
                className="size-6 sm:size-7 md:size-9 lg:size-11 xl:size-14"
                strokeWidth={1.5}
                aria-hidden
              />
              Agents.
            </span>
          </h1>
          <p className="text-muted-foreground max-w-2xl text-base md:text-lg">
            Notes, canvas, and agents in one workspace. Every AI change is a typed
            patch — nothing moves without your OK.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="gap-2">
              <TrackedLink
                href="/signup"
                event={EVENTS.LANDING_CTA_CLICK}
                eventProps={{ location: "hero", href: "/signup", label: "Get started" }}
              >
                Get started
                <ArrowRight className="size-4" />
              </TrackedLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <TrackedLink
                href="#use-cases"
                event={EVENTS.LANDING_CTA_CLICK}
                eventProps={{ location: "hero", href: "#use-cases", label: "See use cases" }}
              >
                See use cases
              </TrackedLink>
            </Button>
          </div>

          {/* Animated split hero preview */}
          <div className="mt-6 w-full md:mt-10">
            <HeroSplitDemo />
          </div>
        </div>
      </section>

      {/* Use-case combinations menu */}
      <CombinationsSection />

      {/* Six dedicated use-case sections */}
      <div id="features" className="relative">
        <UseCaseSection
          id="use-case-split-view"
          combo={{
            a: { Icon: FileText, label: "Notes" },
            b: { Icon: LayoutGrid, label: "Canvas" },
            glyph: "plus",
          }}
          orbIcon={LayoutGrid}
          title={"Think in prose.\nSketch in parallel."}
          body="Split-view puts your notes and canvas side by side, either surface driving the other. Reference a shape by name, jump to it from your prose. Update the diagram, the mention stays alive."
          demo={<SplitViewDemo />}
        />

        <UseCaseSection
          id="use-case-dsl"
          combo={{
            a: { Icon: Terminal, label: "DSL" },
            b: { Icon: LayoutGrid, label: "Canvas" },
            glyph: "arrow",
          }}
          orbIcon={Terminal}
          title={"Diagram as code.\nDrawn as you type."}
          body="Write A > B in a plain-text DSL and the canvas draws itself. Rename a node, links follow. Diff your architecture the way you diff code — and version it right next to your source."
          demo={<DslDemo />}
          reversed
        />

        <UseCaseSection
          id="use-case-components"
          combo={{
            a: { Icon: FileText, label: "Notes" },
            b: { Icon: Blocks, label: "Components" },
            glyph: "plus",
          }}
          orbIcon={Blocks}
          title={"Live components.\nEmbedded anywhere."}
          body="Build a chart, table, or embed once. Drop it into any note with a slash command. Edit the component, every note that uses it picks up the change — no copy-paste debt."
          demo={<ComponentsDemo />}
        />

        <UseCaseSection
          id="use-case-meetings"
          combo={{
            a: { Icon: Mic, label: "Meetings" },
            b: { Icon: FileText, label: "Notes" },
            glyph: "arrow",
          }}
          orbIcon={Mic}
          title={"Meetings that\nbecome notes."}
          body="Record, transcribe, and extract decisions in one pass. Talking points roll into structured notes — attendees, decisions, action items — so nothing lives only in the audio graveyard."
          demo={<MeetingsDemo />}
          reversed
        />

        <UseCaseSection
          id="use-case-composer"
          combo={{
            a: { Icon: FileText, label: "Notes" },
            b: { Icon: PenLine, label: "Composer" },
            glyph: "plus",
          }}
          orbIcon={PenLine}
          title={"Drafts alongside\ntheir source."}
          body="Scratch messy in notes, refine long-form in the composer. The two stay linked, so revisions never lose the thought that started them and edits to the source reflow the draft."
          demo={<ComposerDemo />}
        />

        <UseCaseSection
          id="use-case-transformer"
          combo={{
            a: { Icon: FileText, label: "Notes" },
            b: { Icon: Sparkles, label: "Transformer" },
            glyph: "arrow",
          }}
          orbIcon={Sparkles}
          title={"One note.\nAny shape you need."}
          body="Point the Transformer at a note, pick an output — Quiz, Flashcards, Mindmap, Infographic. Reshape your knowledge for whoever's on the receiving end without rewriting the source."
          demo={<TransformerDemo />}
          reversed
        />
      </div>

      {/* FAQ */}
      <FAQSection />

      {/* Waitlist */}
      <WaitlistSection />

      {/* Final CTA */}
      <section className="relative flex min-h-[80svh] flex-col items-center justify-center overflow-hidden px-4 py-24 text-center md:px-10 md:py-32">
        <div className="relative mb-10 md:mb-12">
          <Orb Icon={Focus} size={150} ripples={5} />
        </div>
        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-6 px-2">
          <h2 className="text-foreground text-2xl leading-tight font-medium tracking-tight sm:text-3xl md:text-5xl">
            Notes, canvas, agents.
            <br />
            Set up in 60 seconds.
          </h2>
          <p className="text-muted-foreground max-w-md text-base">
            No credit card. Magic-link or Google sign-in. Your workspace boots on first
            login.
          </p>
          <Button asChild size="lg" className="gap-2">
            <TrackedLink
              href="/signup"
              event={EVENTS.LANDING_CTA_CLICK}
              eventProps={{ location: "final", href: "/signup", label: "Get started" }}
            >
              Get started
              <ArrowRight className="size-4" />
            </TrackedLink>
          </Button>
        </div>
      </section>
    </>
  );
}
