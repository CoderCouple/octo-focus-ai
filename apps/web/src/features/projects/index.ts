export { ProjectsTable } from "./components/projects-table";
export { ProjectsStats } from "./components/projects-stats";
export { CreateProjectDialog } from "./components/create-project-dialog";
export { deriveProjectsStats } from "./lib/derive-projects-stats";
export type { ProjectsStats as ProjectsStatsModel } from "./lib/derive-projects-stats";
export {
  createProjectAction,
  deleteProjectAction,
  getProjectAction,
  listProjectsAction,
  renameProjectAction,
} from "./actions/projects-actions";
export {
  getProjectPanePrefAction,
  setProjectPanePrefAction,
} from "./actions/pane-pref-actions";
export type {
  PaneLayout,
  PaneType,
  PanePrefValue,
} from "./api/pane-pref-api";
export {
  PANE_TYPES,
  isPaneLayout,
  isPaneType,
  parsePanePref,
  serializePanePref,
} from "./lib/pane-pref";
// Server-only api fetchers are NOT re-exported here — barrel must stay
// client-safe. RSCs import directly from `./api/projects-api`.
export {
  useCreateProject,
  useDeleteProject,
  useProjects,
  useRenameProject,
} from "./hooks/use-projects";
export { projectKeys } from "./constants";
export type { Project, ProjectCreate, ProjectUpdate } from "./types";
