"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmActionDialog } from "@/components/confirm-action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowUpRight, BarChart3, LayoutGrid, Rows3, Trash2, Wand2 } from "lucide-react";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import { NewTransformationDialog } from "./new-transformation-dialog";
import { TransformationAnalyticsSheet } from "./transformation-analytics-sheet";
import { TransformationsGrid } from "./transformations-grid";
import { useDeleteTransformation, useWorkspaceTransformations } from "../hooks/use-transformer";
import { OUTPUT_META } from "../lib/output-meta";
import type { Transformation, TransformationStatus } from "../types";

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const STATUS_VARIANT: Record<TransformationStatus, "default" | "secondary" | "destructive"> = {
  succeeded: "default",
  running: "secondary",
  pending: "secondary",
  failed: "destructive",
};

export function TransformationsTable({
  workspaceId,
  initialData,
}: {
  workspaceId: string;
  initialData: Transformation[];
}) {
  const { data: rows = initialData } = useWorkspaceTransformations(workspaceId, initialData);
  const remove = useDeleteTransformation(workspaceId);
  const [deleteTarget, setDeleteTarget] = useState<Transformation | null>(null);
  const [analyticsTarget, setAnalyticsTarget] = useState<Transformation | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [view, setView] = useState<"table" | "cards">("table");

  if (rows.length === 0) {
    return (
      <>
        <div className="border-border bg-card mx-4 flex flex-col items-center gap-2 rounded-lg border p-12 text-center lg:mx-6">
          <div className="bg-muted grid size-10 place-items-center rounded-full">
            <Wand2 className="size-5" />
          </div>
          <p className="font-medium">No transformations yet</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Turn any article, note, canvas, text, or file into a quiz, flashcards,
            infographic, mind map, or summary.
          </p>
          <Button className="mt-2" onClick={() => setDialogOpen(true)}>
            New transformation
          </Button>
        </div>
        <NewTransformationDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          workspaceId={workspaceId}
        />
      </>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-2 px-4 lg:px-6">
        <p className="text-muted-foreground text-sm">
          {rows.length} transformation{rows.length === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => {
              if (!v) return;
              const next = v as "table" | "cards";
              setView(next);
              track(EVENTS.TRANSFORMER_VIEW_TOGGLE, { view: next });
            }}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="table" aria-label="Table view">
              <Rows3 className="size-3.5" />
            </ToggleGroupItem>
            <ToggleGroupItem value="cards" aria-label="Card view">
              <LayoutGrid className="size-3.5" />
            </ToggleGroupItem>
          </ToggleGroup>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            New transformation
          </Button>
        </div>
      </div>
      {view === "cards" ? (
        <TransformationsGrid
          rows={rows}
          onOpenAnalytics={setAnalyticsTarget}
          onDelete={setDeleteTarget}
        />
      ) : (
        <div className="px-4 lg:px-6">
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-foreground/5 sticky top-0 z-10">
              <TableRow>
                <TableHead className="min-w-[240px]">Title</TableHead>
                <TableHead className="w-40">Output</TableHead>
                <TableHead className="w-24">Source</TableHead>
                <TableHead className="w-28">Status</TableHead>
                <TableHead className="w-24">Updated</TableHead>
                <TableHead className="w-32 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/transformer/${row.id}`}
                      onClick={() =>
                        track(EVENTS.TRANSFORMER_OPEN, {
                          transformation_id: row.id,
                          output_kind: row.outputKind,
                          from: "table",
                        })
                      }
                      className="font-bold hover:underline underline-offset-4"
                    >
                      {row.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const meta = OUTPUT_META[row.outputKind];
                      const Icon = meta.icon;
                      return (
                        <Badge variant="outline" className="gap-1.5">
                          <Icon className="size-3" />
                          {meta.label}
                        </Badge>
                      );
                    })()}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {row.sourceKind}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[row.status]} className="capitalize">
                      {row.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatUpdated(row.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0.5">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-foreground size-7"
                          >
                            <Link
                              href={`/transformer/${row.id}`}
                              aria-label="Open"
                              onClick={() =>
                                track(EVENTS.TRANSFORMER_OPEN, {
                                  transformation_id: row.id,
                                  output_kind: row.outputKind,
                                  from: "table_icon",
                                })
                              }
                            >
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
                            onClick={() => {
                              track(EVENTS.TRANSFORMER_ANALYTICS_OPEN, {
                                transformation_id: row.id,
                                output_kind: row.outputKind,
                              });
                              setAnalyticsTarget(row);
                            }}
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
                            onClick={() => setDeleteTarget(row)}
                            aria-label="Delete"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      )}
      <NewTransformationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        workspaceId={workspaceId}
      />
      <ConfirmActionDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={deleteTarget ? `Delete "${deleteTarget.title}"?` : "Delete transformation?"}
        description="This action can't be undone."
        actionLabel="Delete"
        onConfirm={() => {
          if (!deleteTarget) return;
          return new Promise<void>((resolve) => {
            remove.mutate(deleteTarget.id, {
              onSuccess: () => {
                toast.success("Deleted");
                resolve();
              },
              onError: (e) => {
                toast.error(e.message);
                resolve();
              },
            });
          });
        }}
      />
      <TransformationAnalyticsSheet
        open={analyticsTarget !== null}
        onOpenChange={(o) => !o && setAnalyticsTarget(null)}
        transformation={analyticsTarget}
      />
    </div>
  );
}
