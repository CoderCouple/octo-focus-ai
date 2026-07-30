import "../globals.css";
import { Focus } from "lucide-react";
import Link from "next/link";
import { PublicHeaderActions } from "./_components/public-header-actions";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-foreground flex min-h-svh flex-col">
      <header className="border-border/60 bg-background/85 sticky top-0 z-40 flex h-14 items-center justify-between border-b px-6 backdrop-blur">
        <Link href="/" className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground grid size-6 place-items-center rounded-md">
            <Focus className="size-3.5" strokeWidth={2.25} />
          </div>
          <span className="text-sm font-semibold tracking-tight">OctoFocusAI</span>
        </Link>
        <PublicHeaderActions />
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
