import type { CreatorSummary, Visibility } from "@octofocus/shared";

export type TranscriptionStatus = "idle" | "pending" | "done" | "failed";

/** Full meeting payload. Mirrors the shape returned by the API. */
export interface Meeting {
  id: string;
  workspaceId: string;
  projectId: string | null;
  createdByUserId: string;
  title: string;
  description: string | null;
  transcript: string;
  summary: string;
  hasAudio: boolean;
  audioContentType: string | null;
  audioDurationSec: number | null;
  audioSizeBytes: number | null;
  audioUploadedAt: string | null;
  transcriptionStatus: TranscriptionStatus;
  transcriptionProvider: string | null;
  transcriptionError: string | null;
  transcriptionFinishedAt: string | null;
  publicSlug: string | null;
  visibility: Visibility;
  publishedAt: string | null;
  lastPublishedAt: string | null;
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  creator?: CreatorSummary | null;
  sharedCount?: number;
}

export interface WorkspaceMeetingSummary {
  id: string;
  title: string;
  description: string | null;
  hasAudio: boolean;
  audioDurationSec: number | null;
  transcriptionStatus: TranscriptionStatus;
  visibility: Visibility;
  publicSlug: string | null;
  createdAt: string;
  updatedAt: string;
  creator: CreatorSummary | null;
  sharedCount: number;
}

export interface MeetingCreateBody {
  title: string;
  description?: string;
  projectId?: string | null;
}
