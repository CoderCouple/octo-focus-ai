import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";

interface DeepgramGrantResponse {
  access_token?: string;
  expires_in?: number;
}

export interface DeepgramSessionToken {
  accessToken: string;
  expiresAt: Date;
  expiresInSeconds: number;
}

const GRANT_URL = "https://api.deepgram.com/v1/auth/grant";

@Injectable()
export class DeepgramService {
  private readonly logger = new Logger(DeepgramService.name);

  async mintSessionToken(): Promise<DeepgramSessionToken> {
    const apiKey = process.env.DEEPGRAM_API_KEY;
    if (!apiKey) {
      throw new ServiceUnavailableException(
        "DEEPGRAM_API_KEY is not set on the API — live transcription is disabled.",
      );
    }

    let response: Response;
    try {
      response = await fetch(GRANT_URL, {
        method: "POST",
        headers: {
          Authorization: `Token ${apiKey}`,
          "Content-Type": "application/json",
        },
      });
    } catch (err) {
      this.logger.error({ err }, "Deepgram grant request failed at the network layer.");
      throw new ServiceUnavailableException("Could not reach Deepgram to mint a token.");
    }

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      this.logger.warn(
        `Deepgram grant returned ${response.status}: ${text.slice(0, 200)}`,
      );
      throw new ServiceUnavailableException("Deepgram refused to mint a session token.");
    }

    let payload: DeepgramGrantResponse;
    try {
      payload = (await response.json()) as DeepgramGrantResponse;
    } catch (err) {
      this.logger.error({ err }, "Deepgram grant response was not valid JSON.");
      throw new ServiceUnavailableException("Deepgram returned an unreadable response.");
    }

    const accessToken = payload.access_token;
    const expiresIn = payload.expires_in;
    if (!accessToken || typeof expiresIn !== "number" || expiresIn <= 0) {
      this.logger.error(
        { payload },
        "Deepgram grant response was missing access_token or expires_in.",
      );
      throw new ServiceUnavailableException("Deepgram returned an incomplete token.");
    }

    return {
      accessToken,
      expiresInSeconds: expiresIn,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    };
  }
}
