import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  Meeting,
  MeetingCreateBody,
  WorkspaceMeetingSummary,
} from "./types";

export function useWorkspaceMeetings(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["meetings", "workspace", workspaceId],
    enabled: !!workspaceId,
    queryFn: () =>
      api.get<WorkspaceMeetingSummary[]>(`/workspaces/${workspaceId}/meetings`),
  });
}

/**
 * Fetches a single meeting. When transcription is pending, refetches
 * every 3s so the transcript appears live once the async job finishes.
 */
export function useMeeting(meetingId: string | undefined) {
  return useQuery({
    queryKey: ["meeting", meetingId],
    enabled: !!meetingId,
    queryFn: () => api.get<Meeting>(`/meetings/${meetingId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.transcriptionStatus;
      return status === "pending" ? 3_000 : false;
    },
  });
}

export function useCreateMeeting(workspaceId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: MeetingCreateBody) =>
      api.post<Meeting>(`/workspaces/${workspaceId}/meetings`, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["meetings", "workspace", workspaceId] });
    },
  });
}
