import "server-only";
import { serverFetch } from "@/lib/api/server-fetch";
import type {
  CreateTransformationRequest,
  Transformation,
  TransformationTemplate,
} from "../types";

export function listTemplatesApi(workspaceId: string) {
  return serverFetch<TransformationTemplate[]>(
    `/workspaces/${workspaceId}/transformation-templates`,
  );
}

export function listWorkspaceTransformationsApi(workspaceId: string) {
  return serverFetch<Transformation[]>(`/workspaces/${workspaceId}/transformations`);
}

export function listProjectTransformationsApi(projectId: string) {
  return serverFetch<Transformation[]>(`/projects/${projectId}/transformations`);
}

export function getTransformationApi(id: string) {
  return serverFetch<Transformation>(`/transformations/${id}`);
}

export function createTransformationApi(body: CreateTransformationRequest) {
  return serverFetch<Transformation>(`/transformations`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function deleteTransformationApi(id: string) {
  return serverFetch<Transformation>(`/transformations/${id}`, { method: "DELETE" });
}
