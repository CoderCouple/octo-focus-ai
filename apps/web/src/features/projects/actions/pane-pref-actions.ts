"use server";

import { runAction } from "@/lib/api/action";
import {
  getProjectPanePrefApi,
  setProjectPanePrefApi,
  type PaneValue,
} from "../api/pane-pref-api";

export async function getProjectPanePrefAction(projectId: string) {
  return runAction(() => getProjectPanePrefApi(projectId));
}

export async function setProjectPanePrefAction(projectId: string, pane: PaneValue) {
  return runAction(() => setProjectPanePrefApi(projectId, pane));
}
