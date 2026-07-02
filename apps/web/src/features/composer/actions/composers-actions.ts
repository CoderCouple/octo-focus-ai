"use server";

import { runAction } from "@/lib/api/action";
import {
  getProjectCompositionApi,
  listCompositionMessagesApi,
} from "../api/composers-api";

export async function getProjectCompositionAction(projectId: string) {
  return runAction(() => getProjectCompositionApi(projectId));
}

export async function listCompositionMessagesAction(compositionId: string) {
  return runAction(() => listCompositionMessagesApi(compositionId));
}
