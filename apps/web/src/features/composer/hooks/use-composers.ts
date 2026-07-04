"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import {
  deleteComposerAction,
  getProjectCompositionAction,
  listCompositionMessagesAction,
  listWorkspaceComposersAction,
} from "../actions/composers-actions";
import { composerKeys } from "../constants";
import type { Composition, CompositionMessage, WorkspaceCompositionSummary } from "../types";

function unwrap<T>(r: { success: true; data: T } | { success: false; message: string }): T {
  if (!r.success) throw new Error(r.message);
  return r.data;
}

export function useProjectComposition(projectId: string, initialData?: Composition) {
  return useQuery({
    queryKey: composerKeys.compositionForProject(projectId),
    queryFn: async () => unwrap(await getProjectCompositionAction(projectId)),
    initialData,
    enabled: Boolean(projectId),
  });
}

export function useCompositionMessages(
  compositionId: string | undefined,
  initialData?: CompositionMessage[],
) {
  return useQuery({
    queryKey: compositionId ? composerKeys.messages(compositionId) : ["composer", "messages", "none"],
    queryFn: async () =>
      compositionId
        ? unwrap(await listCompositionMessagesAction(compositionId))
        : ([] as CompositionMessage[]),
    initialData,
    enabled: Boolean(compositionId),
  });
}

export function useWorkspaceComposers(
  workspaceId: string,
  initialData?: WorkspaceCompositionSummary[],
) {
  return useQuery({
    queryKey: composerKeys.workspaceList(workspaceId),
    queryFn: async () => unwrap(await listWorkspaceComposersAction(workspaceId)),
    initialData,
    enabled: Boolean(workspaceId),
  });
}

export function useDeleteComposer(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (compositionId: string) => {
      const r = await deleteComposerAction(compositionId);
      if (!r.success) throw new Error(r.message);
    },
    onSuccess: (_data, compositionId) => {
      track(EVENTS.COMPOSER_DELETE, { composition_id: compositionId });
      qc.invalidateQueries({ queryKey: composerKeys.workspaceList(workspaceId) });
    },
  });
}
