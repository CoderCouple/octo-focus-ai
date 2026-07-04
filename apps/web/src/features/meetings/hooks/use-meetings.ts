"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import {
  createMeetingAction,
  deleteMeetingAction,
  listProjectMeetingsAction,
  listWorkspaceMeetingsAction,
  updateMeetingAction,
} from "../actions/meetings-actions";
import { meetingKeys } from "../constants";
import type { Meeting, MeetingCreate, MeetingUpdate, WorkspaceMeetingSummary } from "../types";

function unwrap<T>(r: { success: true; data: T } | { success: false; message: string }): T {
  if (!r.success) throw new Error(r.message);
  return r.data;
}

export function useWorkspaceMeetings(
  workspaceId: string,
  initialData?: WorkspaceMeetingSummary[],
) {
  return useQuery({
    queryKey: meetingKeys.list(workspaceId),
    queryFn: async () => unwrap(await listWorkspaceMeetingsAction(workspaceId)),
    initialData,
    enabled: Boolean(workspaceId),
  });
}

export function useProjectMeetings(projectId: string, initialData?: Meeting[]) {
  return useQuery({
    queryKey: meetingKeys.projectList(projectId),
    queryFn: async () => unwrap(await listProjectMeetingsAction(projectId)),
    initialData,
    enabled: Boolean(projectId),
  });
}

export function useCreateMeeting(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: MeetingCreate) =>
      unwrap(await createMeetingAction(workspaceId, body)),
    onSuccess: (data, vars) => {
      track(EVENTS.MEETINGS_CREATE, {
        meeting_id: data.id,
        has_project: Boolean(vars.projectId),
      });
      qc.invalidateQueries({ queryKey: meetingKeys.list(workspaceId) });
    },
  });
}

export function useDeleteMeeting(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await deleteMeetingAction(id)),
    onSuccess: (_data, id) => {
      track(EVENTS.MEETINGS_DELETE, { meeting_id: id });
      qc.invalidateQueries({ queryKey: meetingKeys.list(workspaceId) });
    },
  });
}

export function useRenameMeeting(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) =>
      unwrap(await updateMeetingAction(id, { title })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: meetingKeys.list(workspaceId) });
    },
  });
}
