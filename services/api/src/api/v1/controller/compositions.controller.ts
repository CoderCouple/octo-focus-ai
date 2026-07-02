import { Body, Controller, Delete, Get, Param, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import type { AuthenticatedRequest } from "../../../auth/supabase-auth.guard";
import { SupabaseAuthGuard } from "../../../auth/supabase-auth.guard";
import { SkipResponseInterceptor } from "../../../common/interceptor/skip-response-interceptor.decorator";
import { ZodValidationPipe } from "../../../common/zod-validation.pipe";
import { CompositionsService } from "../../../service/compositions.service";
import {
  ComposerStreamRequestSchema,
  type ComposerStreamRequest,
} from "../request/composition.request";
import {
  compositionMessageToDto,
  compositionToDto,
  type CompositionDto,
  type CompositionMessageDto,
  type WorkspaceCompositionSummaryDto,
} from "../response/composition.response";

const IdParam = new ZodValidationPipe(z.string().min(1).max(64));

/**
 * Composer thread endpoints.
 *
 *   GET  /v1/projects/:projectId/composition           → get-or-create
 *   GET  /v1/compositions/:id/messages                 → chat log
 *   POST /v1/compositions/:id/stream                   → SSE tool-use stream
 */
@Controller()
@UseGuards(SupabaseAuthGuard)
export class CompositionsController {
  constructor(private readonly service: CompositionsService) {}

  @Get("projects/:projectId/composition")
  async getForProject(
    @Param("projectId", IdParam) projectId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<CompositionDto> {
    return compositionToDto(await this.service.getOrCreateForProject(projectId, req.user.id));
  }

  @Get("workspaces/:workspaceId/compositions")
  async listForWorkspace(
    @Param("workspaceId", IdParam) workspaceId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<WorkspaceCompositionSummaryDto[]> {
    const rows = await this.service.listForWorkspace(workspaceId, req.user.id);
    return rows.map((r) => ({
      id: r.id,
      projectId: r.projectId,
      projectName: r.projectName,
      updatedAt: r.updatedAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
      messageCount: r.messageCount,
    }));
  }

  @Get("compositions/:id")
  async getOne(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<CompositionDto> {
    return compositionToDto(await this.service.getOne(id, req.user.id));
  }

  @Delete("compositions/:id")
  async softDelete(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<CompositionDto> {
    return compositionToDto(await this.service.softDelete(id, req.user.id));
  }

  @Get("compositions/:id/messages")
  async listMessages(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<CompositionMessageDto[]> {
    const rows = await this.service.listMessages(id, req.user.id);
    return rows.map(compositionMessageToDto);
  }

  /**
   * SSE shape:
   *   data: {"type":"block","block":{...}}\n\n     — per emitted card
   *   data: {"type":"done"}\n\n                    — completion
   *   data: {"type":"error","message":"..."}\n\n   — on failure
   *
   * Mirrors the code-to-diagram/stream endpoint (see that controller
   * for the CORS + raw-response reasoning).
   */
  @Post("compositions/:id/stream")
  @SkipResponseInterceptor()
  async stream(
    @Param("id", IdParam) id: string,
    @Body(new ZodValidationPipe(ComposerStreamRequestSchema)) body: ComposerStreamRequest,
    @Req() request: AuthenticatedRequest & { raw: IncomingMessage },
    @Res() reply: { raw: ServerResponse },
  ): Promise<void> {
    const raw = reply.raw;
    const origin = request.raw.headers.origin ?? process.env.WEB_ORIGIN ?? "*";
    raw.setHeader("Access-Control-Allow-Origin", origin);
    raw.setHeader("Access-Control-Allow-Credentials", "true");
    raw.setHeader("Vary", "Origin");
    raw.setHeader("Content-Type", "text/event-stream");
    raw.setHeader("Cache-Control", "no-cache, no-transform");
    raw.setHeader("Connection", "keep-alive");
    raw.flushHeaders?.();

    const send = (payload: Record<string, unknown>) => {
      raw.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      for await (const event of this.service.streamAssistantResponse(id, body, request.user.id)) {
        send(event as unknown as Record<string, unknown>);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      send({ type: "error", message });
    } finally {
      raw.end();
    }
  }
}
