"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { track } from "@/lib/analytics/posthog";

type Props = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: ReactNode;
    event: string;
    eventProps?: Record<string, unknown>;
  };

/**
 * Drop-in replacement for `next/link` that fires a PostHog event on
 * click. The event fires *before* navigation so PostHog can flush the
 * request during the browser's beforeunload. Any onClick passed in
 * still runs.
 */
export function TrackedLink({
  event,
  eventProps,
  onClick,
  children,
  ...props
}: Props) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    track(event, eventProps);
    onClick?.(e);
  };
  return (
    <Link {...props} onClick={handleClick}>
      {children}
    </Link>
  );
}
