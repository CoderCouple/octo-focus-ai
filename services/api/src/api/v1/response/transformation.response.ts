import type {
  OutputKind,
  SourceKind,
  Transformation,
  TransformationOutput,
  TransformationStatus,
  TransformationTemplate,
} from "../../../model/transformation.model";
import type { Visibility } from "../../../model/project.model";

export interface TransformationTemplateDto {
  id: string;
  workspaceId: string | null;
  name: string;
  description: string;
  outputKind: OutputKind;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransformationDto {
  id: string;
  workspaceId: string;
  projectId: string | null;
  templateId: string;
  createdByUserId: string;
  title: string;
  outputKind: OutputKind;
  sourceKind: SourceKind;
  sourceUrl: string | null;
  sourceText: string;
  sourceRefId: string | null;
  sourceMeta: Record<string, unknown>;
  output: TransformationOutput;
  status: TransformationStatus;
  errorMessage: string | null;
  publicSlug: string | null;
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
}

export function templateToDto(t: TransformationTemplate): TransformationTemplateDto {
  return {
    id: t.id,
    workspaceId: t.workspaceId,
    name: t.name,
    description: t.description,
    outputKind: t.outputKind,
    isSystem: t.isSystem,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

export function transformationToDto(t: Transformation): TransformationDto {
  return {
    id: t.id,
    workspaceId: t.workspaceId,
    projectId: t.projectId,
    templateId: t.templateId,
    createdByUserId: t.createdByUserId,
    title: t.title,
    outputKind: t.outputKind,
    sourceKind: t.sourceKind,
    sourceUrl: t.sourceUrl,
    sourceText: t.sourceText,
    sourceRefId: t.sourceRefId,
    sourceMeta: t.sourceMeta,
    output: t.output,
    status: t.status,
    errorMessage: t.errorMessage,
    publicSlug: t.publicSlug,
    visibility: t.visibility,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}
