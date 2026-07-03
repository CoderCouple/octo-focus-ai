"use client";

import { IconDotsVertical } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmActionDialog } from "@/components/confirm-action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BarChart3, Wand2 } from "lucide-react";
import { NewTransformationDialog } from "./new-transformation-dialog";
import { TransformationAnalyticsSheet } from "./transformation-analytics-sheet";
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
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          New transformation
        </Button>
      </div>
      <div className="px-4 lg:px-6">
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-foreground/5 sticky top-0 z-10">
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="w-32">Output</TableHead>
                <TableHead className="w-32">Source</TableHead>
                <TableHead className="w-28">Status</TableHead>
                <TableHead className="w-24">Updated</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/transformer/${row.id}`}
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
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground size-7"
                        >
                          <IconDotsVertical className="size-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem asChild>
                          <Link href={`/transformer/${row.id}`}>Open</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setAnalyticsTarget(row)}>
                          <BarChart3 className="size-3.5" />
                          Analytics
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setDeleteTarget(row)}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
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
