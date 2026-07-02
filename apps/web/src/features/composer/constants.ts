export const composerKeys = {
  all: ["composer"] as const,
  compositionForProject: (projectId: string) =>
    [...composerKeys.all, "project", projectId] as const,
  messages: (compositionId: string) =>
    [...composerKeys.all, "messages", compositionId] as const,
  workspaceList: (workspaceId: string) =>
    [...composerKeys.all, "workspace", workspaceId] as const,
};
