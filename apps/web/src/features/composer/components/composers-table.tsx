"use client";

import {
  IconArrowsSort,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
} from "@tabler/icons-react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpRight, BarChart3, LayoutGrid, Rows3, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import { ConfirmActionDialog } from "@/components/confirm-action-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { GenericAnalyticsSheet } from "@/components/analytics-sheet";
import { ComposersGrid } from "./composers-grid";
import { useDeleteComposer, useWorkspaceComposers } from "../hooks/use-composers";
import type { WorkspaceCompositionSummary } from "../types";

type SortKey =
  | "updated-desc"
  | "updated-asc"
  | "project-asc"
  | "project-desc"
  | "messages-desc";

const SORT_OPTIONS: { key: SortKey; label: string; sorting: SortingState }[] = [
  { key: "updated-desc", label: "Updated (newest)", sorting: [{ id: "updatedAt", desc: true }] },
  { key: "updated-asc", label: "Updated (oldest)", sorting: [{ id: "updatedAt", desc: false }] },
  { key: "project-asc", label: "Project (A → Z)", sorting: [{ id: "projectName", desc: false }] },
  { key: "project-desc", label: "Project (Z → A)", sorting: [{ id: "projectName", desc: true }] },
  {
    key: "messages-desc",
    label: "Most messages",
    sorting: [{ id: "messageCount", desc: true }],
  },
];

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ComposersTable({
  workspaceId,
  initialData,
}: {
  workspaceId: string;
  initialData: WorkspaceCompositionSummary[];
}) {
  const { data: rows = initialData } = useWorkspaceComposers(workspaceId, initialData);
  const remove = useDeleteComposer(workspaceId);
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceCompositionSummary | null>(null);
  const [analyticsTarget, setAnalyticsTarget] = useState<WorkspaceCompositionSummary | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("updated-desc");
  const [view, setView] = useState<"table" | "cards">("table");
  const sorting = useMemo(
    () => SORT_OPTIONS.find((o) => o.key === sortKey)?.sorting ?? [],
    [sortKey],
  );
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const columns: ColumnDef<WorkspaceCompositionSummary>[] = useMemo(
    () => [
      {
        accessorKey: "projectName",
        header: "Project",
        cell: ({ row }) => (
          <Link
            href={`/composer/${row.original.id}`}
            onClick={() =>
              track(EVENTS.COMPOSER_OPEN, {
                composition_id: row.original.id,
                from: "table",
              })
            }
            className="font-bold hover:underline underline-offset-4"
          >
            {row.original.projectName}
          </Link>
        ),
      },
      {
        accessorKey: "messageCount",
        header: "Messages",
        cell: ({ row }) => (
          <span className="text-muted-foreground tabular-nums">
            {row.original.messageCount}
          </span>
        ),
      },
      {
        accessorKey: "updatedAt",
        header: "Updated",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {formatUpdated(row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-0.5">
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-foreground size-7"
                  >
                    <Link
                      href={`/composer/${row.original.id}`}
                      aria-label="Open"
                      onClick={() =>
                        track(EVENTS.COMPOSER_OPEN, {
                          composition_id: row.original.id,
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
                    onClick={() => setAnalyticsTarget(row.original)}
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
                    onClick={() => setDeleteTarget(row.original)}
                    aria-label="Delete"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        ),
      },
    ],
    [],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.key === sortKey)?.label ?? "Sort";

  if (rows.length === 0) {
    return (
      <div className="border-border bg-card mx-4 flex flex-col items-center gap-3 rounded-lg border p-12 text-center lg:mx-6">
        <div className="bg-muted grid size-10 place-items-center rounded-full">
          <Sparkles className="size-5" />
        </div>
        <p className="font-medium">No compositions yet</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          Start one from here, or open an existing project and switch to the
          Composer pane.
        </p>
        <CreateProjectDialog
          workspaceId={workspaceId}
          label="New composition"
          mode="composer"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-2 px-4 lg:px-6">
        <p className="text-muted-foreground text-sm">
          {rows.length} composition{rows.length === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => {
              if (!v) return;
              setView(v as "table" | "cards");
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
          <CreateProjectDialog
            workspaceId={workspaceId}
            label="New composition"
            mode="composer"
          />
          <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <IconArrowsSort />
              <span className="hidden lg:inline">{currentSortLabel}</span>
              <span className="lg:hidden">Sort</span>
              <IconChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {SORT_OPTIONS.map((opt) => (
              <DropdownMenuItem
                key={opt.key}
                onSelect={() => setSortKey(opt.key)}
                className={sortKey === opt.key ? "bg-accent font-medium" : ""}
              >
                {opt.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>

      {view === "cards" ? (
        <ComposersGrid rows={rows} onDelete={setDeleteTarget} />
      ) : (
      <div className="px-4 lg:px-6">
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-foreground/5 sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={header.column.id === "actions" ? "w-12 text-right" : ""}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.id === "actions" ? "w-12 text-right" : ""}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      )}

      <div className="flex items-center justify-between gap-4 px-4 lg:px-6">
        <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
          {view === "cards" ? "Card view" : `${rows.length} composition${rows.length === 1 ? "" : "s"}`}
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden items-center gap-2 lg:flex">
            <Label htmlFor="composers-rows-per-page" className="text-sm font-medium">
              Rows per page
            </Label>
            <Select
              value={`${pagination.pageSize}`}
              onValueChange={(v) =>
                setPagination((p) => ({ ...p, pageSize: Number(v), pageIndex: 0 }))
              }
            >
              <SelectTrigger size="sm" className="w-20" id="composers-rows-per-page">
                <SelectValue placeholder={pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 50].map((size) => (
                  <SelectItem key={size} value={`${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm font-medium">
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {Math.max(table.getPageCount(), 1)}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="hidden size-8 lg:flex"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">First page</span>
              <IconChevronsLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">Previous</span>
              <IconChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">Next</span>
              <IconChevronRight />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="hidden size-8 lg:flex"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">Last page</span>
              <IconChevronsRight />
            </Button>
          </div>
        </div>
      </div>

      <ConfirmActionDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={
          deleteTarget
            ? `Delete composition for "${deleteTarget.projectName}"?`
            : "Delete composition?"
        }
        description="The thread and all its messages are removed. This action can't be undone."
        actionLabel="Delete composition"
        typeToConfirm={
          deleteTarget
            ? { value: deleteTarget.projectName, label: "project name" }
            : undefined
        }
        onConfirm={() => {
          if (!deleteTarget) return;
          return new Promise<void>((resolve) => {
            remove.mutate(deleteTarget.id, {
              onSuccess: () => {
                toast.success("Composition deleted");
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
      <GenericAnalyticsSheet
        open={analyticsTarget !== null}
        onOpenChange={(o) => !o && setAnalyticsTarget(null)}
        resource={
          analyticsTarget
            ? {
                id: analyticsTarget.id,
                title: analyticsTarget.projectName || "Untitled",
                visibility: null,
                publicSlug: null,
                createdAt: analyticsTarget.createdAt,
                updatedAt: analyticsTarget.updatedAt,
              }
            : null
        }
        kindLabel="composition"
        publicPrefix="/p"
      />
    </div>
  );
}
