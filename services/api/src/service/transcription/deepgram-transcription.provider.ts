import { Injectable, Logger } from "@nestjs/common";
import type { TranscriptionProvider } from "./transcription.provider";
import {
  TranscribeInput,
  TranscribeResult,
  TranscriptionConfigError,
  TranscriptionRequestError,
} from "./transcription.types";

interface DeepgramPrerecordedResponse {
  results?: {
    channels?: Array<{
      detected_language?: string;
      alternatives?: Array<{ transcript?: string }>;
    }>;
  };
}

const LISTEN_URL = "https://api.deepgram.com/v1/listen";
const DEFAULT_MODEL = "nova-3";

@Injectable()
export class DeepgramTranscriptionProvider implements TranscriptionProvider {
  readonly name = "deepgram" as const;
  private readonly logger = new Logger(DeepgramTranscriptionProvider.name);

  async transcribe(input: TranscribeInput): Promise<TranscribeResult> {
    const apiKey = process.env.DEEPGRAM_API_KEY;
    if (!apiKey) {
      throw new TranscriptionConfigError(
        "DEEPGRAM_API_KEY is not set — transcription is disabled.",
      );
    }

    const model = process.env.DEEPGRAM_MODEL ?? DEFAULT_MODEL;
    const url = `${LISTEN_URL}?model=${encodeURIComponent(model)}&smart_format=true&punctuate=true&detect_language=true`;

    const startedAt = Date.now();
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Token ${apiKey}`,
          "Content-Type": input.contentType,
        },
        body: new Uint8Array(input.content),
      });
    } catch (err) {
      throw new TranscriptionRequestError(
        "Network error contacting Deepgram.",
        err,
      );
    }

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      this.logger.warn(`Deepgram returned ${response.status}: ${text.slice(0, 200)}`);
      throw new TranscriptionRequestError(
        `Deepgram refused the request (${response.status}).`,
      );
    }

    let payload: DeepgramPrerecordedResponse;
    try {
      payload = (await response.json()) as DeepgramPrerecordedResponse;
    } catch (err) {
      throw new TranscriptionRequestError("Deepgram returned invalid JSON.", err);
    }

    const channel = payload.results?.channels?.[0];
    const transcript = channel?.alternatives?.[0]?.transcript;
    if (typeof transcript !== "string") {
      throw new TranscriptionRequestError(
        "Deepgram response was missing a transcript.",
      );
    }

    const result: TranscribeResult = {
      text: transcript,
      latencyMs: Date.now() - startedAt,
    };
    if (channel?.detected_language) {
      result.languageDetected = channel.detected_language;
    }
    return result;
  }
}
