import { Focus } from "lucide-react";
import Link from "next/link";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { EVENTS } from "@/lib/analytics/events";

const NAV_LINKS = [
  { href: "#use-cases", label: "Use cases" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
];

export function MarketingNav() {
  return (
    <nav className="fixed top-0 right-0 left-0 z-50 border-b border-transparent">
      <div className="bg-background/60 supports-[backdrop-filter]:bg-background/40 flex items-center justify-between px-4 py-3 backdrop-blur md:px-10">
        <Link href="/" className="text-foreground flex items-center gap-2">
          <div className="bg-primary text-primary-foreground grid size-6 place-items-center rounded-md">
            <Focus className="size-3.5" strokeWidth={2.25} />
          </div>
          <span className="text-sm font-semibold tracking-tight">OctoFocusAI</span>
        </Link>

        <div className="text-muted-foreground hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <TrackedLink
              key={link.href}
              href={link.href}
              event={EVENTS.LANDING_CTA_CLICK}
              eventProps={{ location: "nav", href: link.href, label: link.label }}
              className="hover:text-foreground rounded-md px-2.5 py-1.5 text-sm transition-colors"
            >
              {link.label}
            </TrackedLink>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <TrackedLink
              href="/login"
              event={EVENTS.LANDING_CTA_CLICK}
              eventProps={{ location: "nav", href: "/login", label: "Sign in" }}
            >
              Sign in
            </TrackedLink>
          </Button>
          <Button asChild size="sm">
            <TrackedLink
              href="/signup"
              event={EVENTS.LANDING_CTA_CLICK}
              eventProps={{ location: "nav", href: "/signup", label: "Get started" }}
            >
              Get started
            </TrackedLink>
          </Button>
        </div>
      </div>
    </nav>
  );
}
