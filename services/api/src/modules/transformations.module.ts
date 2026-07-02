import { Module } from "@nestjs/common";
import { PublicTransformationsController } from "../api/v1/controller/public-transformations.controller";
import { TransformationsController } from "../api/v1/controller/transformations.controller";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../db/database.module";
import { CanvasesRepository } from "../db/repository/canvases.repository";
import { PagesRepository } from "../db/repository/pages.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import {
  TransformationTemplatesRepository,
  TransformationsRepository,
} from "../db/repository/transformations.repository";
import { SourceIngestionService } from "../service/source-ingestion.service";
import { TransformationTemplatesService } from "../service/transformation-templates.service";
import { TransformationsService } from "../service/transformations.service";
import { ProjectsModule } from "./projects.module";
import { WorkspacesModule } from "./workspaces.module";

@Module({
  imports: [DatabaseModule, AuthModule, WorkspacesModule, ProjectsModule],
  controllers: [TransformationsController, PublicTransformationsController],
  providers: [
    TransformationsRepository,
    TransformationTemplatesRepository,
    TransformationsService,
    TransformationTemplatesService,
    SourceIngestionService,
    // Referenced by the ingestion service for note/canvas source kinds.
    PagesRepository,
    CanvasesRepository,
    ProjectsRepository,
  ],
  exports: [TransformationsService, TransformationTemplatesService],
})
export class TransformationsModule {}
