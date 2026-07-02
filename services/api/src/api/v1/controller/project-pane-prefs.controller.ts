import { Body, Controller, Get, Param, Put, Req, UseGuards } from "@nestjs/common";
import { z } from "zod";
import type { AuthenticatedRequest } from "../../../auth/supabase-auth.guard";
import { SupabaseAuthGuard } from "../../../auth/supabase-auth.guard";
import { ZodValidationPipe } from "../../../common/zod-validation.pipe";
import {
  ProjectPanePrefsService,
  type PaneValue,
} from "../../../service/project-pane-prefs.service";

const IdParam = new ZodValidationPipe(z.string().min(1).max(64));
const PaneBodySchema = z.object({
  pane: z.enum(["notes", "both", "canvas", "composer"]),
});
type PaneBody = z.infer<typeof PaneBodySchema>;

interface PanePrefDto {
  pane: PaneValue | null;
}

@Controller()
@UseGuards(SupabaseAuthGuard)
export class ProjectPanePrefsController {
  constructor(private readonly service: ProjectPanePrefsService) {}

  @Get("projects/:projectId/pane-pref")
  async get(
    @Param("projectId", IdParam) projectId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<PanePrefDto> {
    return { pane: await this.service.get(projectId, req.user.id) };
  }

  @Put("projects/:projectId/pane-pref")
  async set(
    @Param("projectId", IdParam) projectId: string,
    @Body(new ZodValidationPipe(PaneBodySchema)) body: PaneBody,
    @Req() req: AuthenticatedRequest,
  ): Promise<PanePrefDto> {
    await this.service.set(projectId, req.user.id, body.pane);
    return { pane: body.pane };
  }
}
