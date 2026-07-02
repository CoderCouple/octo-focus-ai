import "server-only";
import { serverFetch } from "@/lib/api/server-fetch";

/**
 * Pane type — which resource kind occupies a pane slot.
 *
 * `notes` is the only value backed by a 1:1 project child (there's
 * always at most one page per project). `canvas` and `composer` are
 * the same. `meetings` and `components` are 1:N — the pane renders
 * a project-scoped list.
 */
export type PaneType =
  | "notes"
  | "canvas"
  | "composer"
  | "meetings"
  | "components"
  | "transformer";

/** Which slot(s) are visible in the split view. */
export type PaneLayout = "A" | "both" | "B";

/**
 * Persisted preference. Serialised as `"<paneA>|<paneB>|<layout>"`
 * in the `pane` column — a simple pipe-string keeps the backend
 * schema unchanged. Legacy single-value strings (`"notes"`,
 * `"canvas"`, `"composer"`, `"both"`) still parse — see
 * `parsePanePref` on the client.
 */
export interface PanePrefValue {
  paneA: PaneType;
  paneB: PaneType;
  layout: PaneLayout;
}

/** Wire format returned by the API — a raw string or null. */
export interface PanePrefDto {
  pane: string | null;
}

export function getProjectPanePrefApi(projectId: string) {
  return serverFetch<PanePrefDto>(`/projects/${projectId}/pane-pref`);
}

/**
 * Server-side setter kept for compatibility with existing callers.
 * The value is now a serialised string; the API accepts any of the
 * legacy single tokens or the new pipe format.
 */
export function setProjectPanePrefApi(projectId: string, pane: string) {
  return serverFetch<PanePrefDto>(`/projects/${projectId}/pane-pref`, {
    method: "PUT",
    body: JSON.stringify({ pane }),
  });
}
