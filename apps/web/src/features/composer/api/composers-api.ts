import "server-only";
import { serverFetch } from "@/lib/api/server-fetch";
import type {
  Composition,
  CompositionMessage,
  WorkspaceCompositionSummary,
} from "../types";

export function getProjectCompositionApi(projectId: string) {
  return serverFetch<Composition>(`/projects/${projectId}/composition`);
}

export function getCompositionApi(compositionId: string) {
  return serverFetch<Composition>(`/compositions/${compositionId}`);
}

export function listCompositionMessagesApi(compositionId: string) {
  return serverFetch<CompositionMessage[]>(`/compositions/${compositionId}/messages`);
}

export function listWorkspaceComposersApi(workspaceId: string) {
  return serverFetch<WorkspaceCompositionSummary[]>(`/workspaces/${workspaceId}/compositions`);
}

export function deleteComposerApi(compositionId: string) {
  return serverFetch<Composition>(`/compositions/${compositionId}`, { method: "DELETE" });
}
