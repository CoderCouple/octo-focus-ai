import { Module } from "@nestjs/common";
import { CompositionsController } from "../api/v1/controller/compositions.controller";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../db/database.module";
import { CompositionsRepository } from "../db/repository/compositions.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import { CompositionsService } from "../service/compositions.service";
import { ProjectsModule } from "./projects.module";
import { WorkspacesModule } from "./workspaces.module";

@Module({
  imports: [DatabaseModule, AuthModule, WorkspacesModule, ProjectsModule],
  controllers: [CompositionsController],
  providers: [CompositionsRepository, CompositionsService, ProjectsRepository],
  exports: [CompositionsService, CompositionsRepository],
})
export class CompositionsModule {}
