/**
 * Canonical, stable names for every surface in the app. Emitted as the
 * `page` property on the `page.view` PostHog event so funnels and
 * retention charts don't have to regex over pathnames that carry
 * volatile ids (workspace slugs, resource ids, share tokens, …).
 *
 * Order matters — the first matching entry wins. Keep the id-carrying
 * routes before their list parents (e.g. `/workspace/meetings/[id]`
 * before `/workspace/meetings`).
 */
type Rule = { test: RegExp; name: string };

const RULES: Rule[] = [
  // Marketing
  { test: /^\/$/, name: "landing" },
  { test: /^\/privacy\/?$/, name: "marketing.privacy" },
  { test: /^\/terms\/?$/, name: "marketing.terms" },

  // Auth
  { test: /^\/login\/?$/, name: "auth.login" },
  { test: /^\/signup\/?$/, name: "auth.signup" },
  { test: /^\/cli\/connect\/relay\/?$/, name: "auth.cli.relay" },
  { test: /^\/cli\/connect\/?$/, name: "auth.cli.connect" },
  { test: /^\/cli\/callback\/?$/, name: "auth.cli.callback" },
  { test: /^\/invite\/[^/]+\/?$/, name: "invite" },

  // Workspace — id-carrying detail routes first
  { test: /^\/workspace\/meetings\/[^/]+\/?$/, name: "workspace.meeting_detail" },
  { test: /^\/workspace\/components\/[^/]+\/?$/, name: "workspace.component_detail" },
  { test: /^\/workspace\/settings\/tokens\/?$/, name: "workspace.settings.tokens" },
  { test: /^\/workspace\/settings\/?$/, name: "workspace.settings" },
  { test: /^\/workspace\/notes\/?$/, name: "workspace.notes" },
  { test: /^\/workspace\/canvas\/?$/, name: "workspace.canvas" },
  { test: /^\/workspace\/projects\/?$/, name: "workspace.projects" },
  { test: /^\/workspace\/composer\/?$/, name: "workspace.composer" },
  { test: /^\/workspace\/transformer\/?$/, name: "workspace.transformer" },
  { test: /^\/workspace\/meetings\/?$/, name: "workspace.meetings" },
  { test: /^\/workspace\/components\/?$/, name: "workspace.components" },
  { test: /^\/workspace\/?$/, name: "workspace.home" },

  // Focus (full-viewport resource views)
  { test: /^\/note\/[^/]+\/?$/, name: "focus.note" },
  { test: /^\/canvas\/[^/]+\/?$/, name: "focus.canvas" },
  { test: /^\/composer\/[^/]+\/?$/, name: "focus.composer" },
  { test: /^\/transformer\/[^/]+\/?$/, name: "focus.transformer" },
  { test: /^\/project\/[^/]+\/?$/, name: "focus.project" },

  // Public / share
  { test: /^\/t\/[^/]+\/?$/, name: "public.transformer" },
  { test: /^\/c\/[^/]+\/?$/, name: "public.component" },
  { test: /^\/f\/[^/]+\/?$/, name: "public.figure" },
  { test: /^\/share\/[^/]+\/?$/, name: "public.share" },
  { test: /^\/p\/[^/]+\/[^/]+\/?$/, name: "public.page" },

  // Legacy redirect target — briefly visible in analytics if a bookmark hits it
  { test: /^\/app(\/|$)/, name: "legacy.app_redirect" },
];

/**
 * Map a Next.js pathname to a stable page name. Returns `"unknown"`
 * so unmatched paths surface in dashboards rather than silently
 * dropping the event.
 */
export function resolvePageName(pathname: string): string {
  for (const rule of RULES) {
    if (rule.test.test(pathname)) return rule.name;
  }
  return "unknown";
}
