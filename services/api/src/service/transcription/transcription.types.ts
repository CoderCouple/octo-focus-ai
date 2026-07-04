export type TranscriptionProviderName = "deepgram" | "elevenlabs";

export interface TranscribeInput {
  content: Buffer;
  contentType: string;
  durationSec?: number;
}

export interface TranscribeResult {
  text: string;
  languageDetected?: string;
  latencyMs: number;
}

export class TranscriptionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TranscriptionConfigError";
  }
}

export class TranscriptionRequestError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "TranscriptionRequestError";
  }
}
