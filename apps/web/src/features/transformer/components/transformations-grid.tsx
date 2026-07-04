"use client";

import Link from "next/link";
import { ArrowUpRight, BarChart3, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { OUTPUT_META } from "../lib/output-meta";
import type { Transformation, TransformationStatus } from "../types";

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const STATUS_VARIANT: Record<
  TransformationStatus,
  "default" | "secondary" | "destructive"
> = {
  succeeded: "default",
  running: "secondary",
  pending: "secondary",
  failed: "destructive",
};

export interface TransformationsGridProps {
  rows: Transformation[];
  onOpenAnalytics: (row: Transformation) => void;
  onDelete: (row: Transformation) => void;
}

export function TransformationsGrid({
  rows,
  onOpenAnalytics,
  onDelete,
}: TransformationsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 lg:grid-cols-3 lg:px-6">
      {rows.map((row) => {
        const meta = OUTPUT_META[row.outputKind];
        const OutputIcon = meta.icon;
        return (
          <Card key={row.id} className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/transformer/${row.id}`}
                  className="line-clamp-2 text-sm font-bold hover:underline underline-offset-4"
                >
                  {row.title}
                </Link>
              </div>
              <Badge variant="outline" className="shrink-0 gap-1 text-[10px]">
                <OutputIcon className="size-2.5" />
                {meta.label}
              </Badge>
            </div>

            <div className="text-muted-foreground flex items-center gap-3 text-xs">
              <span className="capitalize">{row.sourceKind}</span>
              <span>·</span>
              <Badge variant={STATUS_VARIANT[row.status]} className="capitalize text-[10px]">
                {row.status}
              </Badge>
              <span>·</span>
              <span>{formatUpdated(row.updatedAt)}</span>
            </div>

            <div className="mt-auto flex items-center justify-end gap-0.5 border-t pt-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-foreground size-7"
                  >
                    <Link href={`/transformer/${row.id}`} aria-label="Open">
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Open</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-foreground size-7"
                    onClick={() => onOpenAnalytics(row)}
                    aria-label="Analytics"
                  >
                    <BarChart3 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Analytics</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive size-7"
                    onClick={() => onDelete(row)}
                    aria-label="Delete"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete</TooltipContent>
              </Tooltip>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
