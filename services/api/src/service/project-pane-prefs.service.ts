import { Injectable } from "@nestjs/common";
import { NotFound } from "../common/error/error-factory";
import { ProjectPanePrefsRepository } from "../db/repository/project-pane-prefs.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import { WorkspacesService } from "./workspaces.service";

export type PaneValue = "notes" | "both" | "canvas" | "composer";

const VALID_PANES: readonly PaneValue[] = ["notes", "both", "canvas", "composer"];

export function isPaneValue(v: string): v is PaneValue {
  return (VALID_PANES as readonly string[]).includes(v);
}

/**
 * Per-user pane preference for the project split view. Reads default
 * to `null` — the client falls back to its own heuristic when no
 * preference is stored.
 */
@Injectable()
export class ProjectPanePrefsService {
  constructor(
    private readonly repo: ProjectPanePrefsRepository,
    private readonly projectsRepo: ProjectsRepository,
    private readonly workspacesService: WorkspacesService,
  ) {}

  private async requireAccess(projectId: string, actorUserId: string) {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
  }

  async get(projectId: string, actorUserId: string): Promise<PaneValue | null> {
    await this.requireAccess(projectId, actorUserId);
    const row = await this.repo.find(actorUserId, projectId);
    if (!row) return null;
    return isPaneValue(row.pane) ? row.pane : null;
  }

  async set(projectId: string, actorUserId: string, pane: PaneValue): Promise<void> {
    await this.requireAccess(projectId, actorUserId);
    await this.repo.upsert(actorUserId, projectId, pane);
  }
}
