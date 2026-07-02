"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/api/action";
import {
  createTransformationApi,
  deleteTransformationApi,
  getTransformationApi,
  listProjectTransformationsApi,
  listTemplatesApi,
  listWorkspaceTransformationsApi,
  publishTransformationApi,
  unpublishTransformationApi,
} from "../api/transformer-api";
import type { CreateTransformationRequest } from "../types";

export async function listTransformationTemplatesAction(workspaceId: string) {
  return runAction(() => listTemplatesApi(workspaceId));
}

export async function listWorkspaceTransformationsAction(workspaceId: string) {
  return runAction(() => listWorkspaceTransformationsApi(workspaceId));
}

export async function listProjectTransformationsAction(projectId: string) {
  return runAction(() => listProjectTransformationsApi(projectId));
}

export async function getTransformationAction(id: string) {
  return runAction(() => getTransformationApi(id));
}

export async function createTransformationAction(body: CreateTransformationRequest) {
  return runAction(async () => {
    const row = await createTransformationApi(body);
    revalidatePath("/workspace/transformer");
    return row;
  });
}

export async function deleteTransformationAction(id: string) {
  return runAction(async () => {
    await deleteTransformationApi(id);
    revalidatePath("/workspace/transformer");
  });
}

export async function publishTransformationAction(id: string) {
  return runAction(() => publishTransformationApi(id));
}

export async function unpublishTransformationAction(id: string) {
  return runAction(() => unpublishTransformationApi(id));
}
