"use server";

import { runAction } from "@/lib/api/action";
import {
  getProjectPanePrefApi,
  setProjectPanePrefApi,
} from "../api/pane-pref-api";

export async function getProjectPanePrefAction(projectId: string) {
  return runAction(() => getProjectPanePrefApi(projectId));
}

export async function setProjectPanePrefAction(projectId: string, pane: string) {
  return runAction(() => setProjectPanePrefApi(projectId, pane));
}
