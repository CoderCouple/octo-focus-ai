import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { z } from "zod";
import { ZodValidationPipe } from "../../../common/zod-validation.pipe";
import { TransformationsService } from "../../../service/transformations.service";
import {
  transformationToDto,
  type TransformationDto,
} from "../response/transformation.response";

const SlugParam = new ZodValidationPipe(
  z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
);

/**
 * Unauthenticated public read for /t/<slug> views. Only returns rows
 * whose visibility is not `private`.
 */
@Controller()
export class PublicTransformationsController {
  constructor(private readonly service: TransformationsService) {}

  @Get("public/transformations/:slug")
  async getBySlug(
    @Param("slug", SlugParam) slug: string,
  ): Promise<TransformationDto> {
    const row = await this.service.getPublicBySlug(slug);
    if (!row) throw new NotFoundException("Not found");
    return transformationToDto(row);
  }
}
