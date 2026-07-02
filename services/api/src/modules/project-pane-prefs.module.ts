import { Module } from "@nestjs/common";
import { ProjectPanePrefsController } from "../api/v1/controller/project-pane-prefs.controller";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../db/database.module";
import { ProjectPanePrefsRepository } from "../db/repository/project-pane-prefs.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import { ProjectPanePrefsService } from "../service/project-pane-prefs.service";
import { ProjectsModule } from "./projects.module";
import { WorkspacesModule } from "./workspaces.module";

@Module({
  imports: [DatabaseModule, AuthModule, WorkspacesModule, ProjectsModule],
  controllers: [ProjectPanePrefsController],
  providers: [ProjectPanePrefsRepository, ProjectPanePrefsService, ProjectsRepository],
})
export class ProjectPanePrefsModule {}
