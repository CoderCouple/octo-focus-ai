import { Controller, Post, UseGuards } from "@nestjs/common";
import { SupabaseAuthGuard } from "../../../auth/supabase-auth.guard";
import { DeepgramService } from "../../../service/deepgram.service";
import type { DeepgramSessionTokenDto } from "../response/deepgram.response";

@Controller("deepgram")
@UseGuards(SupabaseAuthGuard)
export class DeepgramController {
  constructor(private readonly deepgram: DeepgramService) {}

  @Post("session-token")
  async mintSessionToken(): Promise<DeepgramSessionTokenDto> {
    const token = await this.deepgram.mintSessionToken();
    return {
      accessToken: token.accessToken,
      expiresAt: token.expiresAt.toISOString(),
      expiresInSeconds: token.expiresInSeconds,
    };
  }
}
