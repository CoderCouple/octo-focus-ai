"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import {
  createTransformationAction,
  deleteTransformationAction,
  listProjectTransformationsAction,
  listTransformationTemplatesAction,
  listWorkspaceTransformationsAction,
} from "../actions/transformer-actions";
import { getTransformationClientApi } from "../api/transformer-client-api";
import { transformerKeys } from "../constants";
import type {
  CreateTransformationRequest,
  Transformation,
  TransformationTemplate,
} from "../types";

function unwrap<T>(r: { success: true; data: T } | { success: false; message: string }): T {
  if (!r.success) throw new Error(r.message);
  return r.data;
}

export function useTransformationTemplates(
  workspaceId: string,
  initialData?: TransformationTemplate[],
) {
  return useQuery({
    queryKey: transformerKeys.templates(workspaceId),
    queryFn: async () => unwrap(await listTransformationTemplatesAction(workspaceId)),
    initialData,
    enabled: Boolean(workspaceId),
  });
}

export function useWorkspaceTransformations(
  workspaceId: string,
  initialData?: Transformation[],
) {
  return useQuery({
    queryKey: transformerKeys.workspaceList(workspaceId),
    queryFn: async () => unwrap(await listWorkspaceTransformationsAction(workspaceId)),
    initialData,
    enabled: Boolean(workspaceId),
  });
}

export function useProjectTransformations(projectId: string, initialData?: Transformation[]) {
  return useQuery({
    queryKey: transformerKeys.projectList(projectId),
    queryFn: async () => unwrap(await listProjectTransformationsAction(projectId)),
    initialData,
    enabled: Boolean(projectId),
  });
}

export function useCreateTransformation(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateTransformationRequest) =>
      unwrap(await createTransformationAction(body)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: transformerKeys.workspaceList(workspaceId) });
    },
  });
}

export function useDeleteTransformation(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const r = await deleteTransformationAction(id);
      if (!r.success) throw new Error(r.message);
    },
    onSuccess: (_data, id) => {
      track(EVENTS.TRANSFORMER_DELETE, { transformation_id: id });
      qc.invalidateQueries({ queryKey: transformerKeys.workspaceList(workspaceId) });
    },
  });
}

/**
 * Poll a transformation until status is terminal. Reuses the
 * client-side (browser) fetch so we don't hit a server action every
 * tick and burn Next.js RSC bandwidth.
 */
export function usePollTransformation(
  id: string | null,
  initialData?: Transformation,
): { data: Transformation | null; error: string | null } {
  const [data, setData] = useState<Transformation | null>(initialData ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    let handle: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      try {
        const next = await getTransformationClientApi(id);
        if (!active) return;
        setData(next);
        if (next.status === "running" || next.status === "pending") {
          handle = setTimeout(tick, 2000);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
      }
    };

    // If we already know the initial state is terminal, no poll.
    if (initialData && initialData.status !== "running" && initialData.status !== "pending") {
      setData(initialData);
      return;
    }
    void tick();
    return () => {
      active = false;
      if (handle) clearTimeout(handle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return { data, error };
}
