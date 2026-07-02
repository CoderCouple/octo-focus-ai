import "server-only";
import { serverFetch } from "@/lib/api/server-fetch";
import type { Composition, CompositionMessage } from "../types";

export function getProjectCompositionApi(projectId: string) {
  return serverFetch<Composition>(`/projects/${projectId}/composition`);
}

export function listCompositionMessagesApi(compositionId: string) {
  return serverFetch<CompositionMessage[]>(`/compositions/${compositionId}/messages`);
}
