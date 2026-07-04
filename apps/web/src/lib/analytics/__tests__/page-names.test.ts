import { describe, expect, it } from "vitest";
import { resolvePageName } from "../page-names";

describe("resolvePageName", () => {
  const cases: Array<[string, string]> = [
    // Marketing
    ["/", "landing"],
    ["/privacy", "marketing.privacy"],
    ["/terms", "marketing.terms"],

    // Auth
    ["/login", "auth.login"],
    ["/signup", "auth.signup"],
    ["/cli/connect", "auth.cli.connect"],
    ["/cli/connect/relay", "auth.cli.relay"],
    ["/cli/callback", "auth.cli.callback"],
    ["/invite/share_abc", "invite"],

    // Workspace lists
    ["/workspace", "workspace.home"],
    ["/workspace/notes", "workspace.notes"],
    ["/workspace/canvas", "workspace.canvas"],
    ["/workspace/projects", "workspace.projects"],
    ["/workspace/composer", "workspace.composer"],
    ["/workspace/transformer", "workspace.transformer"],
    ["/workspace/meetings", "workspace.meetings"],
    ["/workspace/components", "workspace.components"],
    ["/workspace/settings", "workspace.settings"],
    ["/workspace/settings/tokens", "workspace.settings.tokens"],

    // Workspace details (id-carrying — must beat list rules)
    ["/workspace/meetings/mtg_abc", "workspace.meeting_detail"],
    ["/workspace/components/cmp_abc", "workspace.component_detail"],

    // Focus
    ["/note/n_1", "focus.note"],
    ["/canvas/c_1", "focus.canvas"],
    ["/composer/co_1", "focus.composer"],
    ["/transformer/t_1", "focus.transformer"],
    ["/project/p_1", "focus.project"],

    // Public
    ["/t/quiz-slug", "public.transformer"],
    ["/c/cmp_1", "public.component"],
    ["/f/fig_1", "public.figure"],
    ["/share/tok_1", "public.share"],
    ["/p/acme/design-doc", "public.page"],

    // Legacy redirect + unknown fallback
    ["/app/notes", "legacy.app_redirect"],
    ["/app", "legacy.app_redirect"],
    ["/nope/nada", "unknown"],
  ];

  for (const [path, name] of cases) {
    it(`maps ${path} → ${name}`, () => {
      expect(resolvePageName(path)).toBe(name);
    });
  }
});
