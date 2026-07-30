import { Module } from "@nestjs/common";
import { EngagementController } from "../api/v1/controller/engagement.controller";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../db/database.module";
import { EngagementRepository } from "../db/repository/engagement.repository";
import { PagesRepository } from "../db/repository/pages.repository";
import { EngagementService } from "../service/engagement.service";

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [EngagementController],
  providers: [EngagementRepository, PagesRepository, EngagementService],
  exports: [EngagementService, EngagementRepository],
})
export class EngagementModule {}
