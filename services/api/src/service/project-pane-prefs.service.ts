import { Injectable } from "@nestjs/common";
import { NotFound } from "../common/error/error-factory";
import { ProjectPanePrefsRepository } from "../db/repository/project-pane-prefs.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import { WorkspacesService } from "./workspaces.service";

/**
 * Per-user pane preference for the project split view.
 *
 * The `pane` value is an opaque string owned by the client — either
 * a legacy token (`notes`, `both`, `canvas`, `composer`) or the
 * newer pipe format (`<paneA>|<paneB>|<layout>`). This service
 * doesn't parse it; it just persists and returns it verbatim, letting
 * the web app evolve its format without new migrations.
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

  async get(projectId: string, actorUserId: string): Promise<string | null> {
    await this.requireAccess(projectId, actorUserId);
    const row = await this.repo.find(actorUserId, projectId);
    return row?.pane ?? null;
  }

  async set(projectId: string, actorUserId: string, pane: string): Promise<void> {
    await this.requireAccess(projectId, actorUserId);
    await this.repo.upsert(actorUserId, projectId, pane);
  }
}
