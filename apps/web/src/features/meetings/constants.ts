export const meetingKeys = {
  list: (workspaceId: string) => ["meetings", workspaceId] as const,
  projectList: (projectId: string) => ["meetings", "project", projectId] as const,
  detail: (id: string) => ["meeting", id] as const,
};
