import type { Page } from "@octofocus/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useProjectNotes(projectId: string | undefined) {
  return useQuery({
    queryKey: ["project-notes", projectId],
    enabled: !!projectId,
    queryFn: () => api.get<Page[]>(`/projects/${projectId}/pages`),
  });
}

export function useNote(pageId: string | undefined) {
  return useQuery({
    queryKey: ["note", pageId],
    enabled: !!pageId,
    queryFn: () => api.get<Page>(`/pages/${pageId}`),
  });
}
