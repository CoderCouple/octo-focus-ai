import type { Project } from "@octofocus/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useProjects(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["projects", workspaceId],
    enabled: !!workspaceId,
    queryFn: () => api.get<Project[]>(`/workspaces/${workspaceId}/projects`),
  });
}

export function useProject(projectId: string | undefined) {
  return useQuery({
    queryKey: ["project", projectId],
    enabled: !!projectId,
    queryFn: () => api.get<Project>(`/projects/${projectId}`),
  });
}
