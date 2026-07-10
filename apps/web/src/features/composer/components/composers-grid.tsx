"use client";

import { ArrowUpRight, MessageSquare, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { WorkspaceCompositionSummary } from "../types";

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export interface ComposersGridProps {
  rows: WorkspaceCompositionSummary[];
  onDelete: (row: WorkspaceCompositionSummary) => void;
}

export function ComposersGrid({ rows, onDelete }: ComposersGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 lg:grid-cols-3 lg:px-6">
      {rows.map((row) => (
        <Card key={row.id} className="flex flex-col gap-3 p-4">
          <div className="min-w-0 flex-1">
            <Link
              href={`/composer/${row.id}`}
              className="font-semibold hover:underline underline-offset-4 line-clamp-1"
            >
              {row.projectName}
            </Link>
          </div>

          <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3" />
              {row.messageCount} message{row.messageCount === 1 ? "" : "s"}
            </span>
            <span>Updated {formatUpdated(row.updatedAt)}</span>
          </div>

          <div className="mt-auto flex items-center justify-end gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild size="icon" variant="ghost" className="size-7">
                  <Link href={`/composer/${row.id}`}>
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
        </Card>
      ))}
    </div>
  );
}
