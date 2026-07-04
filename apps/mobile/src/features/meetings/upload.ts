import * as FileSystem from "expo-file-system";
import { env } from "@/env";
import { getBearerToken } from "@/lib/supabase";
import type { Meeting } from "./types";

/**
 * Upload a recorded audio file (identified by its local file URI) to
 * POST /meetings/:id/audio. The API's meetings module treats this as
 * the trigger for async transcription — once the upload lands, the
 * meeting row transitions to transcription_status = 'pending' and the
 * configured provider (Deepgram / ElevenLabs) fills in the transcript.
 *
 * Uses expo-file-system's uploadAsync so we stream from disk rather
 * than reading the whole recording into memory. Auth + custom headers
 * ride alongside the binary body — mirroring the web app's shape.
 */
export async function uploadMeetingAudio(params: {
  meetingId: string;
  fileUri: string;
  mimeType: string;
  durationSec: number;
}): Promise<Meeting> {
  const { meetingId, fileUri, mimeType, durationSec } = params;

  const token = await getBearerToken();
  if (!token) {
    throw new Error("Not signed in — can't upload meeting audio.");
  }

  const headers: Record<string, string> = {
    authorization: `Bearer ${token}`,
    "content-type": "application/octet-stream",
    "x-audio-content-type": mimeType,
    "x-audio-duration-sec": String(Math.round(durationSec)),
  };

  const url = joinUrl(env.API_URL, `/meetings/${meetingId}/audio`);
  const result = await FileSystem.uploadAsync(url, fileUri, {
    httpMethod: "POST",
    headers,
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
  });

  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      `Audio upload failed (${result.status}). ${result.body?.slice(0, 200) ?? ""}`,
    );
  }

  try {
    const body = JSON.parse(result.body ?? "{}") as {
      result?: Meeting;
      success?: boolean;
      message?: string;
    };
    if (body?.result) return body.result;
    throw new Error(body?.message ?? "Audio upload returned an unexpected shape.");
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error("Audio upload returned invalid JSON.");
    }
    throw err;
  }
}

function joinUrl(base: string, path: string): string {
  const b = base.endsWith("/") ? base.slice(0, -1) : base;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}
