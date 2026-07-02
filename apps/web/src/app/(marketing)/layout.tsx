import type { Metadata } from "next";
import { MarketingFooter } from "./_components/marketing-footer";
import { MarketingNav } from "./_components/marketing-nav";

const title = "OctoFocusAI — the AI workspace for humans and agents";
const description =
  "Block-based notes, diagram-as-code canvas, and AI agents that never move things without asking. Monochrome, keyboard-first, built for structure.";

export const metadata: Metadata = {
  title: {
    default: title,
    template: "%s · OctoFocusAI",
  },
  description,
  applicationName: "OctoFocusAI",
  keywords: [
    "AI workspace",
    "notes",
    "canvas",
    "diagram as code",
    "AI agents",
    "BlockNote",
    "tldraw",
  ],
  openGraph: {
    type: "website",
    title,
    description,
    siteName: "OctoFocusAI",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-foreground min-h-svh">
      <MarketingNav />
      <main className="relative">{children}</main>
      <MarketingFooter />
    </div>
  );
}
