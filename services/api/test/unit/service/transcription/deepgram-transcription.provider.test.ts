import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeepgramTranscriptionProvider } from "../../../../src/service/transcription/deepgram-transcription.provider";
import {
  TranscriptionConfigError,
  TranscriptionRequestError,
} from "../../../../src/service/transcription/transcription.types";

const AUDIO = Buffer.from("fake audio bytes");

describe("DeepgramTranscriptionProvider", () => {
  const originalKey = process.env.DEEPGRAM_API_KEY;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.env.DEEPGRAM_API_KEY = "test-master-key";
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    if (originalKey === undefined) delete process.env.DEEPGRAM_API_KEY;
    else process.env.DEEPGRAM_API_KEY = originalKey;
  });

  it("returns the transcript from a happy-path response", async () => {
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          results: {
            channels: [
              {
                detected_language: "en",
                alternatives: [{ transcript: "hello world" }],
              },
            ],
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await new DeepgramTranscriptionProvider().transcribe({
      content: AUDIO,
      contentType: "audio/webm",
    });

    expect(result.text).toBe("hello world");
    expect(result.languageDetected).toBe("en");
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toContain("api.deepgram.com/v1/listen");
    expect(String(url)).toContain("model=nova-3");
    expect(String(url)).toContain("smart_format=true");
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toBe("Token test-master-key");
    expect(headers["Content-Type"]).toBe("audio/webm");
  });

  it("throws TranscriptionConfigError when DEEPGRAM_API_KEY is missing", async () => {
    delete process.env.DEEPGRAM_API_KEY;
    await expect(
      new DeepgramTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionConfigError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("throws TranscriptionRequestError on non-2xx", async () => {
    fetchSpy.mockResolvedValue(new Response("nope", { status: 401 }));
    await expect(
      new DeepgramTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionRequestError);
  });

  it("throws when the response has no transcript", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ results: { channels: [{ alternatives: [{}] }] } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(
      new DeepgramTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionRequestError);
  });

  it("wraps network errors in TranscriptionRequestError", async () => {
    fetchSpy.mockRejectedValue(new Error("dns failure"));
    await expect(
      new DeepgramTranscriptionProvider().transcribe({
        content: AUDIO,
        contentType: "audio/webm",
      }),
    ).rejects.toBeInstanceOf(TranscriptionRequestError);
  });
});
