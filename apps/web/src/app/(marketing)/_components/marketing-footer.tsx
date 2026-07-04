import { Focus } from "lucide-react";
import Link from "next/link";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { EVENTS } from "@/lib/analytics/events";

const FOOTER_LINKS = [
  { href: "#features", label: "Features" },
  { href: "/login", label: "Sign in" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function MarketingFooter() {
  return (
    <footer className="border-border/40 relative z-10 border-t px-6 py-10 md:px-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
        <Link href="/" className="text-foreground flex items-center gap-2">
          <div className="bg-primary text-primary-foreground grid size-6 place-items-center rounded-md">
            <Focus className="size-3.5" strokeWidth={2.25} />
          </div>
          <span className="text-sm font-semibold tracking-tight">OctoFocusAI</span>
        </Link>
        <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs">
          {FOOTER_LINKS.map((link) => (
            <TrackedLink
              key={link.href}
              href={link.href}
              event={EVENTS.MARKETING_FOOTER_LINK_CLICK}
              eventProps={{ href: link.href, label: link.label }}
              className="hover:text-foreground transition-colors"
            >
              {link.label}
            </TrackedLink>
          ))}
          <span>© 2026 OctoFocusAI</span>
        </div>
      </div>
    </footer>
  );
}
