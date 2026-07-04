import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  Composition,
  CompositionMessage,
  WorkspaceCompositionSummary,
} from "./types";

export function useWorkspaceComposers(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["composers", "workspace", workspaceId],
    enabled: !!workspaceId,
    queryFn: () =>
      api.get<WorkspaceCompositionSummary[]>(
        `/workspaces/${workspaceId}/compositions`,
      ),
  });
}

export function useComposition(compositionId: string | undefined) {
  return useQuery({
    queryKey: ["composition", compositionId],
    enabled: !!compositionId,
    queryFn: () => api.get<Composition>(`/compositions/${compositionId}`),
  });
}

export function useCompositionMessages(compositionId: string | undefined) {
  return useQuery({
    queryKey: ["composition-messages", compositionId],
    enabled: !!compositionId,
    queryFn: () =>
      api.get<CompositionMessage[]>(
        `/compositions/${compositionId}/messages`,
      ),
  });
}
