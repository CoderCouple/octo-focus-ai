import type { Canvas } from "@octofocus/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useProjectCanvases(projectId: string | undefined) {
  return useQuery({
    queryKey: ["project-canvases", projectId],
    enabled: !!projectId,
    queryFn: () => api.get<Canvas[]>(`/projects/${projectId}/canvases`),
  });
}

export function useCanvas(canvasId: string | undefined) {
  return useQuery({
    queryKey: ["canvas", canvasId],
    enabled: !!canvasId,
    queryFn: () => api.get<Canvas>(`/canvases/${canvasId}`),
  });
}
