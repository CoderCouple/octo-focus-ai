"use client";

import { Mic, Plus, Video } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCreateMeeting, useProjectMeetings } from "../hooks/use-meetings";
import { formatDuration } from "../lib/format-duration";
import type { Meeting } from "../types";

/**
 * Project-scoped meetings pane for the project split view. Lists
 * meetings whose `projectId` matches this project. Meeting.create
 * from here pre-attaches to the project.
 */
export interface MeetingsPaneProps {
  projectId: string;
  workspaceId: string;
  initialData?: Meeting[];
}

export function MeetingsPane({ projectId, workspaceId, initialData }: MeetingsPaneProps) {
  const { data: meetings = initialData ?? [] } = useProjectMeetings(projectId, initialData);
  const create = useCreateMeeting(workspaceId);

  async function handleNew() {
    try {
      const row = await create.mutateAsync({ title: "Untitled meeting", projectId });
      toast.success("Meeting created");
      window.location.href = `/meeting/${row.id}`;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create meeting");
    }
  }

  return (
    <div className="bg-background flex h-full flex-col">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <div className="text-foreground flex items-center gap-2 text-sm font-medium">
          <Video className="size-4" />
          Meetings
        </div>
        <Button size="sm" variant="ghost" onClick={handleNew} disabled={create.isPending}>
          <Plus className="size-3.5" />
          New
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto p-3">
        {meetings.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="space-y-2">
            {meetings.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/meeting/${m.id}`}
                  className="border-border bg-card hover:border-foreground/40 block rounded-lg border p-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-medium">{m.title}</p>
                    {m.hasAudio ? (
                      <span className="text-muted-foreground flex items-center gap-1 text-[10px]">
                        <Mic className="size-3" />
                        {m.audioDurationSec ? formatDuration(m.audioDurationSec) : "audio"}
                      </span>
                    ) : null}
                  </div>
                  {m.summary ? (
                    <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                      {m.summary}
                    </p>
                  ) : m.description ? (
                    <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                      {m.description}
                    </p>
                  ) : null}
                  <p className="text-muted-foreground mt-2 text-[10px]">
                    {new Date(m.updatedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 py-12 text-center text-sm">
      <div className="bg-muted grid size-10 place-items-center rounded-full">
        <Video className="size-5" />
      </div>
      <p className="font-medium">No meetings yet</p>
      <p className="max-w-xs">
        Meetings you record while in this project appear here.
      </p>
    </div>
  );
}
