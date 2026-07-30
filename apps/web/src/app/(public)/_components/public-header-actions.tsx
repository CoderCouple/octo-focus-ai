/**
 * Right-side actions for the shared public header. Renders the reader
 * TypographyPicker on `/p/…` published-note surfaces, plus either
 * "Sign in" (anon) or a small avatar link to /workspace (authed).
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TypographyPicker } from "@/features/notes/typography/typography-picker";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface ViewerSummary {
  name: string;
  avatarUrl: string | null;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PublicHeaderActions() {
  const pathname = usePathname();
  const onPublishedNote = pathname?.startsWith("/p/") ?? false;
  const [viewer, setViewer] = useState<ViewerSummary | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createSupabaseBrowserClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (data.user) {
        const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
        setViewer({
          name:
            (typeof meta.full_name === "string" && meta.full_name) ||
            (typeof meta.name === "string" && meta.name) ||
            data.user.email?.split("@")[0] ||
            "You",
          avatarUrl:
            typeof meta.avatar_url === "string" ? (meta.avatar_url as string) : null,
        });
      }
      setReady(true);
    });
    // Keep in sync with sign-out that may happen in another tab.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setViewer(null);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <div className="flex items-center gap-1">
      {onPublishedNote ? <TypographyPicker /> : null}
      {!ready ? null : viewer ? (
        <Link
          href="/workspace"
          className="hover:bg-accent flex items-center gap-2 rounded px-1.5 py-1 text-xs transition-colors"
          aria-label={`Signed in as ${viewer.name} — open workspace`}
        >
          <Avatar className="size-6">
            {viewer.avatarUrl ? (
              <AvatarImage src={viewer.avatarUrl} alt={viewer.name} />
            ) : null}
            <AvatarFallback className="text-[10px] font-semibold">
              {initials(viewer.name)}
            </AvatarFallback>
          </Avatar>
          <span className="text-muted-foreground hidden md:inline">{viewer.name}</span>
        </Link>
      ) : (
        <Link
          href="/login"
          className="text-muted-foreground hover:text-foreground rounded px-2 py-1 text-xs transition-colors"
        >
          Sign in
        </Link>
      )}
    </div>
  );
}
