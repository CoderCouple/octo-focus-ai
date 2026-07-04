import { Injectable, Logger } from "@nestjs/common";
import type { TranscriptionProvider } from "./transcription.provider";
import {
  TranscribeInput,
  TranscribeResult,
  TranscriptionConfigError,
  TranscriptionRequestError,
} from "./transcription.types";

interface ElevenLabsScribeResponse {
  text?: string;
  language_code?: string;
}

const STT_URL = "https://api.elevenlabs.io/v1/speech-to-text";
const DEFAULT_MODEL = "scribe_v1";

@Injectable()
export class ElevenLabsTranscriptionProvider implements TranscriptionProvider {
  readonly name = "elevenlabs" as const;
  private readonly logger = new Logger(ElevenLabsTranscriptionProvider.name);

  async transcribe(input: TranscribeInput): Promise<TranscribeResult> {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      throw new TranscriptionConfigError(
        "ELEVENLABS_API_KEY is not set — transcription is disabled.",
      );
    }

    const model = process.env.ELEVENLABS_MODEL ?? DEFAULT_MODEL;
    const filename = filenameFor(input.contentType);
    const audioBlob = new Blob([input.content as unknown as ArrayBuffer], {
      type: input.contentType,
    });

    const form = new FormData();
    form.append("model_id", model);
    form.append("file", audioBlob, filename);

    const startedAt = Date.now();
    let response: Response;
    try {
      response = await fetch(STT_URL, {
        method: "POST",
        headers: { "xi-api-key": apiKey },
        body: form,
      });
    } catch (err) {
      throw new TranscriptionRequestError(
        "Network error contacting ElevenLabs.",
        err,
      );
    }

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      this.logger.warn(`ElevenLabs returned ${response.status}: ${text.slice(0, 200)}`);
      throw new TranscriptionRequestError(
        `ElevenLabs refused the request (${response.status}).`,
      );
    }

    let payload: ElevenLabsScribeResponse;
    try {
      payload = (await response.json()) as ElevenLabsScribeResponse;
    } catch (err) {
      throw new TranscriptionRequestError("ElevenLabs returned invalid JSON.", err);
    }

    if (typeof payload.text !== "string") {
      throw new TranscriptionRequestError(
        "ElevenLabs response was missing a transcript.",
      );
    }

    const result: TranscribeResult = {
      text: payload.text,
      latencyMs: Date.now() - startedAt,
    };
    if (payload.language_code) {
      result.languageDetected = payload.language_code;
    }
    return result;
  }
}

/**
 * ElevenLabs expects a filename with a recognizable audio extension.
 * We infer one from the MIME type — the audio bytes themselves carry
 * the container, but the filename influences server-side handling.
 */
function filenameFor(contentType: string): string {
  const type = contentType.toLowerCase();
  if (type.includes("wav")) return "recording.wav";
  if (type.includes("mpeg") || type.includes("mp3")) return "recording.mp3";
  if (type.includes("mp4") || type.includes("m4a") || type.includes("aac")) {
    return "recording.m4a";
  }
  if (type.includes("ogg")) return "recording.ogg";
  if (type.includes("flac")) return "recording.flac";
  return "recording.webm";
}
