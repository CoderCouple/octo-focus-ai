"use server";

import { runAction } from "@/lib/api/action";
import {
  getCompositionApi,
  getProjectCompositionApi,
  listCompositionMessagesApi,
  listWorkspaceComposersApi,
} from "../api/composers-api";

export async function getProjectCompositionAction(projectId: string) {
  return runAction(() => getProjectCompositionApi(projectId));
}

export async function getCompositionAction(compositionId: string) {
  return runAction(() => getCompositionApi(compositionId));
}

export async function listCompositionMessagesAction(compositionId: string) {
  return runAction(() => listCompositionMessagesApi(compositionId));
}

export async function listWorkspaceComposersAction(workspaceId: string) {
  return runAction(() => listWorkspaceComposersApi(workspaceId));
}
