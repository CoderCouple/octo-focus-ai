"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";

const FAQS = [
  {
    q: "Who is OctoFocusAI for?",
    a: "Solo builders and small teams that live in the space between prose and diagrams — engineers writing design docs, product folks sketching flows, researchers keeping structured notes. If you'd rather own your Markdown and approve every AI change than trade it away for magic, you'll feel at home.",
  },
  {
    q: "How does the AI actually work? Does it edit my workspace behind my back?",
    a: "No. Every AI change is a typed patch that's logged and, for anything risky, queued for your approval before it lands. You can inspect, reject, or replay any action. Your workspace stays yours — even in agent mode.",
  },
  {
    q: "Do you store my notes as Markdown?",
    a: "Yes. The block editor writes clean Markdown on every save. You can read it, grep it, export it, or pipe it into your own tools — no lock-in to a proprietary format.",
  },
  {
    q: "What's the pricing?",
    a: "Free during private beta. When we open up general availability we'll publish a simple per-seat plan with a generous solo tier. Beta users get grandfathered pricing.",
  },
  {
    q: "Can I self-host or export everything?",
    a: "Full export lands before GA — Markdown for notes, JSON for canvas scenes, an audit log for every agent action. Self-hosting is on the roadmap but not committed yet; talk to us if it's a hard requirement.",
  },
  {
    q: "Why monochrome?",
    a: "Color is expensive attention. In a workspace that has to hold long prose, dense diagrams, and streaming agent output at the same time, spending every hue on your content — not our chrome — keeps the signal high. Functional color (destructive red, focus rings) still shows up where it matters.",
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="relative px-4 py-20 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[minmax(0,320px)_1fr] lg:gap-16">
        <div className="flex flex-col gap-3">
          <span className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
            FAQ
          </span>
          <h2 className="text-foreground text-2xl leading-tight font-medium tracking-tight md:text-4xl">
            Questions we hear the most.
          </h2>
          <p className="text-muted-foreground text-base">
            Missing one?{" "}
            <a
              href="mailto:hello@octofocus.ai"
              className="text-foreground hover:text-muted-foreground underline underline-offset-4"
            >
              Ask us
            </a>
            .
          </p>
        </div>
        <Accordion
          type="single"
          collapsible
          className="w-full"
          onValueChange={(value) => {
            if (!value) return;
            const idx = Number(value.replace("item-", ""));
            const q = FAQS[idx]?.q;
            if (q) track(EVENTS.LANDING_FAQ_EXPAND, { question_index: idx, question: q });
          }}
        >
          {FAQS.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-base font-medium">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm leading-relaxed">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
