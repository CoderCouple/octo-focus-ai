import { Module } from "@nestjs/common";
import { DeepgramTranscriptionProvider } from "../service/transcription/deepgram-transcription.provider";
import { ElevenLabsTranscriptionProvider } from "../service/transcription/elevenlabs-transcription.provider";
import { TranscriptionService } from "../service/transcription/transcription.service";

@Module({
  providers: [
    DeepgramTranscriptionProvider,
    ElevenLabsTranscriptionProvider,
    TranscriptionService,
  ],
  exports: [TranscriptionService],
})
export class TranscriptionModule {}
