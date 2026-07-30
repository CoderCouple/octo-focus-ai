/**
 * Small inline "sign in to react" prompt shown when an anon visitor
 * clicks vote / highlight / comment. Not a modal — anchors under the
 * clicked control so context is preserved.
 */
"use client";

import Link from "next/link";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface AuthWallProps {
  action: string;
  children: React.ReactNode;
  /** Full pathname (with leading /) the user should return to after auth. */
  returnTo: string;
}

export function AuthWall({ action, children, returnTo }: AuthWallProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        className="w-64 space-y-3 p-3"
        align="center"
        side="right"
      >
        <p className="text-foreground text-sm leading-snug">
          Sign in to {action}. Your reaction is public and counted.
        </p>
        <Button asChild size="sm" className="w-full gap-2">
          <Link href={`/login?next=${encodeURIComponent(returnTo)}`}>
            <LogIn className="size-3.5" />
            Sign in to continue
          </Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
}
