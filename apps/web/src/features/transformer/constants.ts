export const transformerKeys = {
  all: ["transformer"] as const,
  templates: (workspaceId: string) =>
    [...transformerKeys.all, "templates", workspaceId] as const,
  workspaceList: (workspaceId: string) =>
    [...transformerKeys.all, "workspace", workspaceId] as const,
  projectList: (projectId: string) =>
    [...transformerKeys.all, "project", projectId] as const,
  detail: (id: string) => [...transformerKeys.all, "detail", id] as const,
};
