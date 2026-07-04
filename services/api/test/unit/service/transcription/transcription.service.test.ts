import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DeepgramTranscriptionProvider } from "../../../../src/service/transcription/deepgram-transcription.provider";
import type { ElevenLabsTranscriptionProvider } from "../../../../src/service/transcription/elevenlabs-transcription.provider";
import { TranscriptionService } from "../../../../src/service/transcription/transcription.service";
import {
  TranscriptionConfigError,
  type TranscribeResult,
} from "../../../../src/service/transcription/transcription.types";

const AUDIO = Buffer.from("audio");
const OK_RESULT: TranscribeResult = { text: "ok", latencyMs: 12 };

function buildSut() {
  const deepgram = {
    name: "deepgram" as const,
    transcribe: vi.fn(async () => OK_RESULT),
  };
  const elevenlabs = {
    name: "elevenlabs" as const,
    transcribe: vi.fn(async () => OK_RESULT),
  };
  const service = new TranscriptionService(
    deepgram as unknown as DeepgramTranscriptionProvider,
    elevenlabs as unknown as ElevenLabsTranscriptionProvider,
  );
  return { service, deepgram, elevenlabs };
}

describe("TranscriptionService", () => {
  const original = process.env.TRANSCRIPTION_PROVIDER;

  beforeEach(() => {
    delete process.env.TRANSCRIPTION_PROVIDER;
  });

  afterEach(() => {
    if (original === undefined) delete process.env.TRANSCRIPTION_PROVIDER;
    else process.env.TRANSCRIPTION_PROVIDER = original;
  });

  it("defaults to deepgram when TRANSCRIPTION_PROVIDER is unset", async () => {
    const { service, deepgram, elevenlabs } = buildSut();
    const out = await service.transcribe({ content: AUDIO, contentType: "audio/webm" });
    expect(deepgram.transcribe).toHaveBeenCalledOnce();
    expect(elevenlabs.transcribe).not.toHaveBeenCalled();
    expect(out.provider).toBe("deepgram");
    expect(out.result).toEqual(OK_RESULT);
  });

  it("routes to elevenlabs when configured", async () => {
    process.env.TRANSCRIPTION_PROVIDER = "elevenlabs";
    const { service, deepgram, elevenlabs } = buildSut();
    const out = await service.transcribe({ content: AUDIO, contentType: "audio/webm" });
    expect(elevenlabs.transcribe).toHaveBeenCalledOnce();
    expect(deepgram.transcribe).not.toHaveBeenCalled();
    expect(out.provider).toBe("elevenlabs");
  });

  it("is case- and whitespace-insensitive on the env value", async () => {
    process.env.TRANSCRIPTION_PROVIDER = "  ElevenLabs  ";
    const { service, elevenlabs } = buildSut();
    await service.transcribe({ content: AUDIO, contentType: "audio/webm" });
    expect(elevenlabs.transcribe).toHaveBeenCalledOnce();
  });

  it("throws TranscriptionConfigError on an unknown provider name", () => {
    process.env.TRANSCRIPTION_PROVIDER = "whisper";
    const { service } = buildSut();
    expect(() => service.resolveProviderName()).toThrow(TranscriptionConfigError);
  });

  it("re-reads env on every call — no caching", async () => {
    const { service, deepgram, elevenlabs } = buildSut();
    process.env.TRANSCRIPTION_PROVIDER = "deepgram";
    await service.transcribe({ content: AUDIO, contentType: "audio/webm" });
    process.env.TRANSCRIPTION_PROVIDER = "elevenlabs";
    await service.transcribe({ content: AUDIO, contentType: "audio/webm" });
    expect(deepgram.transcribe).toHaveBeenCalledOnce();
    expect(elevenlabs.transcribe).toHaveBeenCalledOnce();
  });
});
