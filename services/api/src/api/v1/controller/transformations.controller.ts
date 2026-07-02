import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import type { AuthenticatedRequest } from "../../../auth/supabase-auth.guard";
import { SupabaseAuthGuard } from "../../../auth/supabase-auth.guard";
import { ZodValidationPipe } from "../../../common/zod-validation.pipe";
import { SourceIngestionService } from "../../../service/source-ingestion.service";
import { TransformationTemplatesService } from "../../../service/transformation-templates.service";
import { TransformationsService } from "../../../service/transformations.service";
import {
  CreateTransformationSchema,
  type CreateTransformationRequest,
} from "../request/transformation.request";
import {
  templateToDto,
  transformationToDto,
  type TransformationDto,
  type TransformationTemplateDto,
} from "../response/transformation.response";

const IdParam = new ZodValidationPipe(z.string().min(1).max(64));

/**
 * Transformer endpoints.
 *
 *   GET    /v1/workspaces/:id/transformation-templates
 *   GET    /v1/workspaces/:id/transformations
 *   GET    /v1/projects/:id/transformations
 *   POST   /v1/transformations                         — create + run
 *   GET    /v1/transformations/:id                     — poll
 *   DELETE /v1/transformations/:id
 *   POST   /v1/transformations/upload                  — file → extracted text
 */
@Controller()
@UseGuards(SupabaseAuthGuard)
export class TransformationsController {
  constructor(
    private readonly service: TransformationsService,
    private readonly templates: TransformationTemplatesService,
    private readonly ingestion: SourceIngestionService,
  ) {}

  @Get("workspaces/:workspaceId/transformation-templates")
  async listTemplates(
    @Param("workspaceId", IdParam) workspaceId: string,
    @Req() _req: AuthenticatedRequest,
  ): Promise<TransformationTemplateDto[]> {
    const rows = await this.templates.listAvailable(workspaceId);
    return rows.map(templateToDto);
  }

  @Get("workspaces/:workspaceId/transformations")
  async listForWorkspace(
    @Param("workspaceId", IdParam) workspaceId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto[]> {
    const rows = await this.service.listForWorkspace(workspaceId, req.user.id);
    return rows.map(transformationToDto);
  }

  @Get("projects/:projectId/transformations")
  async listByProject(
    @Param("projectId", IdParam) projectId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto[]> {
    const rows = await this.service.listByProject(projectId, req.user.id);
    return rows.map(transformationToDto);
  }

  @Post("transformations")
  async create(
    @Body(new ZodValidationPipe(CreateTransformationSchema))
    body: CreateTransformationRequest,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto> {
    return transformationToDto(await this.service.createAndRun(body, req.user.id));
  }

  @Get("transformations/:id")
  async getOne(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto> {
    return transformationToDto(await this.service.getOne(id, req.user.id));
  }

  @Delete("transformations/:id")
  async softDelete(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto> {
    return transformationToDto(await this.service.softDelete(id, req.user.id));
  }

  @Patch("transformations/:id/publish")
  async publish(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto> {
    return transformationToDto(await this.service.publish(id, req.user.id));
  }

  @Patch("transformations/:id/unpublish")
  async unpublish(
    @Param("id", IdParam) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<TransformationDto> {
    return transformationToDto(await this.service.unpublish(id, req.user.id));
  }

  /**
   * File upload → extracted text. Body is raw octet-stream (same
   * pattern as meetings audio upload). Custom headers:
   *   x-file-name         — original filename (for the extension check)
   *   x-file-content-type — MIME type
   *
   * Returns { fileText, fileMeta }. Client passes those verbatim in
   * the follow-up `POST /transformations` `source.file*` fields.
   */
  @Post("transformations/upload")
  async upload(
    @Req() req: AuthenticatedRequest & { body: Buffer },
  ): Promise<{ fileText: string; fileMeta: Record<string, unknown> }> {
    const fileName = (req.headers["x-file-name"] as string | undefined) ?? "upload";
    const contentType =
      (req.headers["x-file-content-type"] as string | undefined) ??
      "application/octet-stream";
    const buffer = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(req.body as Uint8Array);
    const ingested = await this.ingestion.ingestFile(fileName, contentType, buffer);
    return { fileText: ingested.text, fileMeta: ingested.meta };
  }
}
