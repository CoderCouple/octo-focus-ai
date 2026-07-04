import { Injectable, Logger } from "@nestjs/common";
import { DeepgramTranscriptionProvider } from "./deepgram-transcription.provider";
import { ElevenLabsTranscriptionProvider } from "./elevenlabs-transcription.provider";
import type { TranscriptionProvider } from "./transcription.provider";
import {
  TranscribeInput,
  TranscribeResult,
  TranscriptionConfigError,
  TranscriptionProviderName,
} from "./transcription.types";

/**
 * Dispatches transcription to the configured provider. The choice is
 * read from `TRANSCRIPTION_PROVIDER` on every call — no caching — so a
 * config change lands without a redeploy. Defaults to `deepgram`.
 */
@Injectable()
export class TranscriptionService {
  private readonly logger = new Logger(TranscriptionService.name);

  constructor(
    private readonly deepgram: DeepgramTranscriptionProvider,
    private readonly elevenlabs: ElevenLabsTranscriptionProvider,
  ) {}

  resolveProviderName(): TranscriptionProviderName {
    const raw = (process.env.TRANSCRIPTION_PROVIDER ?? "deepgram").toLowerCase().trim();
    if (raw === "deepgram" || raw === "elevenlabs") return raw;
    throw new TranscriptionConfigError(
      `TRANSCRIPTION_PROVIDER="${raw}" is not a recognised transcription provider.`,
    );
  }

  private resolveProvider(): TranscriptionProvider {
    const name = this.resolveProviderName();
    return name === "deepgram" ? this.deepgram : this.elevenlabs;
  }

  async transcribe(input: TranscribeInput): Promise<{
    provider: TranscriptionProviderName;
    result: TranscribeResult;
  }> {
    const provider = this.resolveProvider();
    const result = await provider.transcribe(input);
    this.logger.log(
      `Transcribed ${input.content.byteLength} bytes via ${provider.name} in ${result.latencyMs}ms`,
    );
    return { provider: provider.name, result };
  }
}
