import { ServiceUnavailableException } from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeepgramService } from "../../../src/service/deepgram.service";

describe("DeepgramService", () => {
  const originalKey = process.env.DEEPGRAM_API_KEY;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.env.DEEPGRAM_API_KEY = "test-master-key";
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    if (originalKey === undefined) {
      delete process.env.DEEPGRAM_API_KEY;
    } else {
      process.env.DEEPGRAM_API_KEY = originalKey;
    }
  });

  it("mints a session token from Deepgram's grant endpoint", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ access_token: "dg_abc", expires_in: 30 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const before = Date.now();
    const token = await new DeepgramService().mintSessionToken();
    const after = Date.now();

    expect(token.accessToken).toBe("dg_abc");
    expect(token.expiresInSeconds).toBe(30);
    expect(token.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 30_000);
    expect(token.expiresAt.getTime()).toBeLessThanOrEqual(after + 30_000);

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.deepgram.com/v1/auth/grant",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Token test-master-key",
        }),
      }),
    );
  });

  it("throws ServiceUnavailable when DEEPGRAM_API_KEY is missing", async () => {
    delete process.env.DEEPGRAM_API_KEY;
    await expect(new DeepgramService().mintSessionToken()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("throws ServiceUnavailable when Deepgram returns non-2xx", async () => {
    fetchSpy.mockResolvedValue(
      new Response("forbidden", { status: 403 }),
    );
    await expect(new DeepgramService().mintSessionToken()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("throws ServiceUnavailable when Deepgram omits access_token", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ expires_in: 30 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(new DeepgramService().mintSessionToken()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("throws ServiceUnavailable when Deepgram omits or zeroes expires_in", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ access_token: "dg_abc", expires_in: 0 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(new DeepgramService().mintSessionToken()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("wraps network errors in ServiceUnavailable", async () => {
    fetchSpy.mockRejectedValue(new Error("network down"));
    await expect(new DeepgramService().mintSessionToken()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
