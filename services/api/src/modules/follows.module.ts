import { Module } from "@nestjs/common";
import { FollowsController } from "../api/v1/controller/follows.controller";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../db/database.module";
import { FollowsRepository } from "../db/repository/follows.repository";
import { FollowsService } from "../service/follows.service";

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [FollowsController],
  providers: [FollowsRepository, FollowsService],
  exports: [FollowsService],
})
export class FollowsModule {}
