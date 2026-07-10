"use client";

import { ArrowUpRight, Mic, Trash2 } from "lucide-react";
import Link from "next/link";
import { OwnerCell } from "@/components/owner-cell";
import { VisibilityBadge } from "@/components/visibility-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import { formatDuration } from "../lib/format-duration";
import type { WorkspaceMeetingSummary } from "../types";

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export interface MeetingsGridProps {
  rows: WorkspaceMeetingSummary[];
  onDelete: (row: WorkspaceMeetingSummary) => void;
}

export function MeetingsGrid({ rows, onDelete }: MeetingsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 lg:grid-cols-3 lg:px-6">
      {rows.map((row) => (
        <Card key={row.id} className="flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link
                href={`/workspace/meetings/${row.id}`}
                onClick={() =>
                  track(EVENTS.MEETINGS_OPEN, {
                    meeting_id: row.id,
                    from: "grid",
                  })
                }
                className="font-semibold hover:underline underline-offset-4 line-clamp-1"
              >
                {row.title || "Untitled"}
              </Link>
              {row.description ? (
                <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                  {row.description}
                </p>
              ) : null}
            </div>
            <VisibilityBadge visibility={row.visibility} />
          </div>

          <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
            {row.hasAudio ? (
              <span className="inline-flex items-center gap-1">
                <Mic className="size-3" />
                {formatDuration(row.audioDurationSec)}
              </span>
            ) : (
              <span>No recording</span>
            )}
            <span>Updated {formatUpdated(row.updatedAt)}</span>
          </div>

          <div className="mt-auto flex items-center justify-between gap-2">
            <OwnerCell creator={row.creator} />
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button asChild size="icon" variant="ghost" className="size-7">
                    <Link
                      href={`/workspace/meetings/${row.id}`}
                      onClick={() =>
                        track(EVENTS.MEETINGS_OPEN, {
                          meeting_id: row.id,
                          from: "grid_open",
                        })
                      }
                    >
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Open</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    onClick={() => onDelete(row)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
