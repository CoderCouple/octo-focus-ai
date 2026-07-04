import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ElevenLabsTranscriptionProvider } from "../../../../src/service/transcription/elevenlabs-transcription.provider";
import {
  TranscriptionConfigError,
  TranscriptionRequestError,
} from "../../../../src/service/transcription/transcription.types";

const AUDIO = Buffer.from("fake audio bytes");

describe("ElevenLabsTranscriptionProvider", () => {
  const originalKey = process.env.ELEVENLABS_API_KEY;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.env.ELEVENLABS_API_KEY = "test-eleven-key";
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    if (originalKey === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = originalKey;
  });

  it("returns transcript + language from a happy-path response", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ text: "hello world", language_code: "en" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await new ElevenLabsTranscriptionProvider().transcribe({
      content: AUDIO,
      contentType: "audio/webm",
    });

    expect(result.text).toBe("hello world");
    expect(result.languageDetected).toBe("en");

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toBe("https://api.elevenlabs.io/v1/speech-to-text");
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers["xi-api-key"]).toBe("test-eleven-key");
    expect((init as RequestInit).body).toBeInstanceOf(FormData);
    const form = (init as RequestInit).body as FormData;
    expect(form.get("model_id")).toBe("scribe_v1");
    expect(form.get("file")).toBeInstanceOf(Blob);
  });

  it("throws TranscriptionConfigError when ELEVENLABS_API_KEY is missing", async () => {
    delete process.env.ELEVENLABS_API_KEY;
    await expect(
      new ElevenLabsTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionConfigError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("throws TranscriptionRequestError on non-2xx", async () => {
    fetchSpy.mockResolvedValue(new Response("nope", { status: 429 }));
    await expect(
      new ElevenLabsTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionRequestError);
  });

  it("throws when the response is missing text", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ language_code: "en" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(
      new ElevenLabsTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionRequestError);
  });
});
