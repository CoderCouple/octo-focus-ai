import { Injectable, Logger } from "@nestjs/common";
import type {
  MeetingCreate,
  MeetingUpdate,
} from "../api/v1/request/meeting.request";
import { ChangeEventsService } from "../common/change-events.service";
import { BadRequest, NotFound } from "../common/error/error-factory";
import { LlmService } from "../common/llm.service";
import {
  MeetingsRepository,
  type MeetingRowWithMeta,
} from "../db/repository/meetings.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import { toMeeting, type Meeting } from "../model/meeting.model";
import { TranscriptionService } from "./transcription/transcription.service";
import {
  TranscriptionConfigError,
  TranscriptionRequestError,
} from "./transcription/transcription.types";
import { WorkspacesService } from "./workspaces.service";

@Injectable()
export class MeetingsService {
  private readonly logger = new Logger(MeetingsService.name);

  constructor(
    private readonly meetingsRepo: MeetingsRepository,
    private readonly projectsRepo: ProjectsRepository,
    private readonly workspacesService: WorkspacesService,
    private readonly changeEvents: ChangeEventsService,
    private readonly llm: LlmService,
    private readonly transcription: TranscriptionService,
  ) {}

  async listForWorkspace(
    workspaceId: string,
    actorUserId: string,
  ): Promise<MeetingRowWithMeta[]> {
    await this.workspacesService.requireRole(actorUserId, workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    return this.meetingsRepo.listForWorkspace(workspaceId);
  }

  async listByProject(projectId: string, actorUserId: string): Promise<Meeting[]> {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const rows = await this.meetingsRepo.listByProject(projectId);
    return rows.map((r) => toMeeting(r));
  }

  async getOne(meetingId: string, actorUserId: string): Promise<Meeting> {
    const row = await this.meetingsRepo.findById(meetingId);
    if (!row) throw NotFound("Meeting not found.");
    await this.workspacesService.requireRole(actorUserId, row.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    return toMeeting(row);
  }

  async create(
    workspaceId: string,
    input: MeetingCreate,
    actorUserId: string,
  ): Promise<Meeting> {
    await this.workspacesService.requireRole(actorUserId, workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const row = await this.meetingsRepo.insert({
      workspaceId,
      projectId: input.projectId ?? null,
      createdByUserId: actorUserId,
      title: input.title,
      description: input.description ?? null,
    });
    await this.changeEvents.record({
      workspaceId,
      actorType: "USER",
      userId: actorUserId,
      entityType: "meeting",
      entityId: row.id,
      action: "meeting.create",
      after: row,
    });
    return toMeeting(row);
  }

  async update(
    meetingId: string,
    patch: MeetingUpdate,
    actorUserId: string,
  ): Promise<Meeting> {
    const existing = await this.meetingsRepo.findById(meetingId);
    if (!existing) throw NotFound("Meeting not found.");
    await this.workspacesService.requireRole(actorUserId, existing.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const updated = await this.meetingsRepo.updateById(meetingId, {
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.transcript !== undefined ? { transcript: patch.transcript } : {}),
      ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
    });
    if (!updated) throw NotFound("Meeting not found.");
    await this.changeEvents.record({
      workspaceId: existing.workspaceId,
      actorType: "USER",
      userId: actorUserId,
      entityType: "meeting",
      entityId: meetingId,
      action: "meeting.update",
      before: existing,
      after: updated,
      patch,
    });
    return toMeeting(updated);
  }

  async softDelete(meetingId: string, actorUserId: string): Promise<Meeting> {
    const existing = await this.meetingsRepo.findById(meetingId);
    if (!existing) throw NotFound("Meeting not found.");
    await this.workspacesService.requireRole(actorUserId, existing.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const updated = await this.meetingsRepo.softDeleteById(meetingId);
    if (!updated) throw NotFound("Meeting not found.");
    await this.changeEvents.record({
      workspaceId: existing.workspaceId,
      actorType: "USER",
      userId: actorUserId,
      entityType: "meeting",
      entityId: meetingId,
      action: "meeting.delete",
      before: existing,
      after: updated,
    });
    return toMeeting(updated);
  }

  /** Persist the recorded audio blob. */
  async storeAudio(
    meetingId: string,
    actorUserId: string,
    audio: { content: Buffer; contentType: string; durationSec?: number },
  ): Promise<Meeting> {
    const existing = await this.meetingsRepo.findById(meetingId);
    if (!existing) throw NotFound("Meeting not found.");
    await this.workspacesService.requireRole(actorUserId, existing.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const updated = await this.meetingsRepo.storeAudio(meetingId, {
      content: audio.content,
      contentType: audio.contentType,
      ...(audio.durationSec !== undefined ? { durationSec: audio.durationSec } : {}),
      sizeBytes: audio.content.byteLength,
    });
    if (!updated) throw NotFound("Meeting not found.");

    // Fire-and-forget async transcription. Errors surface as a `failed`
    // status on the meeting row — never crash the audio upload.
    void this.runTranscription(meetingId, {
      content: audio.content,
      contentType: audio.contentType,
      ...(audio.durationSec !== undefined ? { durationSec: audio.durationSec } : {}),
    }).catch((err) => {
      this.logger.error(
        { err },
        `Unhandled transcription failure for meeting ${meetingId}.`,
      );
    });

    return toMeeting(updated);
  }

  /**
   * Async transcription pipeline. Not exposed on the controller — kicked
   * off internally by `storeAudio`. Provider selection lives in
   * `TranscriptionService.resolveProviderName()` (env-driven).
   */
  private async runTranscription(
    meetingId: string,
    audio: { content: Buffer; contentType: string; durationSec?: number },
  ): Promise<void> {
    let providerName: string = "unknown";
    try {
      providerName = this.transcription.resolveProviderName();
    } catch (err) {
      if (err instanceof TranscriptionConfigError) {
        this.logger.warn(
          `Transcription skipped for ${meetingId}: ${err.message}`,
        );
        await this.meetingsRepo.markTranscriptionFailed(meetingId, {
          provider: providerName,
          message: err.message,
        });
        return;
      }
      throw err;
    }

    await this.meetingsRepo.markTranscriptionPending(meetingId);

    try {
      const { provider, result } = await this.transcription.transcribe(audio);
      await this.meetingsRepo.markTranscriptionDone(meetingId, {
        transcript: result.text,
        provider,
      });
    } catch (err) {
      const message =
        err instanceof TranscriptionRequestError || err instanceof TranscriptionConfigError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unknown transcription error.";
      this.logger.warn(
        `Transcription failed for ${meetingId} via ${providerName}: ${message}`,
      );
      await this.meetingsRepo.markTranscriptionFailed(meetingId, {
        provider: providerName,
        message,
      });
    }
  }

  async streamAudio(
    meetingId: string,
    actorUserId: string,
  ): Promise<{ content: Buffer; contentType: string }> {
    const row = await this.meetingsRepo.findById(meetingId);
    if (!row) throw NotFound("Meeting not found.");
    await this.workspacesService.requireRole(actorUserId, row.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const audio = await this.meetingsRepo.getAudio(meetingId);
    if (!audio) throw NotFound("No recording uploaded yet.");
    return audio;
  }

  /**
   * Generate a Claude summary of a meeting's transcript and persist
   * it on the meeting row. Synchronous (awaits Claude); the desktop
   * client polls the meeting until `summary` is non-null after
   * calling this endpoint.
   *
   * Why synchronous: a 20-minute meeting transcript is ~3-4k tokens
   * out of Claude; the API takes ~5-15s and the desktop is already
   * sitting on the "Saving meeting…" state. An async ai_runs row
   * adds infrastructure (worker, polling, statuses) for no UX gain
   * at this scale. Revisit when transcripts grow past 30k tokens.
   */
  async summarize(meetingId: string, actorUserId: string): Promise<Meeting> {
    const existing = await this.meetingsRepo.findById(meetingId);
    if (!existing) throw NotFound("Meeting not found.");
    await this.workspacesService.requireRole(actorUserId, existing.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const transcript = (existing.transcript ?? "").trim();
    if (!transcript) {
      throw BadRequest("This meeting has no transcript to summarise yet.");
    }

    const system = [
      "You are an executive-grade meeting note-taker.",
      "Produce a concise, scannable summary from the supplied transcript.",
      "",
      "Structure the output as four short sections in this exact order, each",
      "preceded by a markdown heading:",
      "  ## Summary  — 2-3 sentence executive overview",
      "  ## Key points — 4-7 bullet points of substance",
      "  ## Decisions — bullet list of decisions reached (omit section if none)",
      "  ## Action items — bullet list of owner + action + deadline (omit if none)",
      "",
      "Stay strictly factual. Do not invent attendees, decisions, or owners",
      "that the transcript does not mention. If a name isn't given, use a",
      "neutral placeholder (\"the host\", \"a participant\").",
    ].join("\n");
    const user = `Transcript:\n\n${transcript}`;

    const summary = await this.llm.completeText({
      system,
      user,
      options: { maxTokens: 1600, temperature: 0.2 },
    });

    const updated = await this.meetingsRepo.updateById(meetingId, { summary });
    if (!updated) throw NotFound("Meeting not found.");

    await this.changeEvents.record({
      workspaceId: existing.workspaceId,
      actorType: "USER",
      userId: actorUserId,
      entityType: "meeting",
      entityId: meetingId,
      action: "meeting.summarize",
      before: { summary: existing.summary },
      after: { summary },
    });
    return toMeeting(updated);
  }
}
