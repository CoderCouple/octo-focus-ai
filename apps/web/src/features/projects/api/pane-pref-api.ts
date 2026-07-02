import "server-only";
import { serverFetch } from "@/lib/api/server-fetch";

export type PaneValue = "notes" | "both" | "canvas" | "composer";

export interface PanePrefDto {
  pane: PaneValue | null;
}

export function getProjectPanePrefApi(projectId: string) {
  return serverFetch<PanePrefDto>(`/projects/${projectId}/pane-pref`);
}

export function setProjectPanePrefApi(projectId: string, pane: PaneValue) {
  return serverFetch<PanePrefDto>(`/projects/${projectId}/pane-pref`, {
    method: "PUT",
    body: JSON.stringify({ pane }),
  });
}
