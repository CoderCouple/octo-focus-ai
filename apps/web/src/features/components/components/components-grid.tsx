"use client";

import { ArrowUpRight, Code2, Trash2 } from "lucide-react";
import Link from "next/link";
import { OwnerCell } from "@/components/owner-cell";
import { VisibilityBadge } from "@/components/visibility-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { WorkspaceComponentSummary } from "../types";

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export interface ComponentsGridProps {
  rows: WorkspaceComponentSummary[];
  onDelete: (row: WorkspaceComponentSummary) => void;
}

export function ComponentsGrid({ rows, onDelete }: ComponentsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 lg:grid-cols-3 lg:px-6">
      {rows.map((row) => (
        <Card key={row.id} className="flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link
                href={`/component/${row.id}`}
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
            <span className="inline-flex items-center gap-1 uppercase">
              <Code2 className="size-3" />
              {row.language}
            </span>
            <span>Updated {formatUpdated(row.updatedAt)}</span>
          </div>

          <div className="mt-auto flex items-center justify-between gap-2">
            <OwnerCell creator={row.creator} />
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button asChild size="icon" variant="ghost" className="size-7">
                    <Link href={`/component/${row.id}`}>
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
