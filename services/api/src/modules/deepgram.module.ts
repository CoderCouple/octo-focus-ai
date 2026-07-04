import { Module } from "@nestjs/common";
import { DeepgramController } from "../api/v1/controller/deepgram.controller";
import { AuthModule } from "../auth/auth.module";
import { DeepgramService } from "../service/deepgram.service";

@Module({
  imports: [AuthModule],
  controllers: [DeepgramController],
  providers: [DeepgramService],
  exports: [DeepgramService],
})
export class DeepgramModule {}
