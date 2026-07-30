"use client";

import {
  IconArrowsSort,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconDotsVertical,
} from "@tabler/icons-react";
import { ArrowUpRight, BarChart3, Trash2 } from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/posthog";
import { CreateProjectDialog } from "@/features/projects";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/confirm-action-dialog";
import { OwnerCell } from "@/components/owner-cell";
import { ReviewersCell } from "@/components/reviewers-cell";
import { StatusBadge } from "@/components/status-badge";
import { VisibilityBadge } from "@/components/visibility-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDeleteNote, useRenameNote, useWorkspaceNotes } from "../hooks/use-notes";
import { noteStatusLabel } from "../lib/derive-notes-stats";
import type { WorkspacePageSummary } from "../types";
import { NoteAnalyticsSheet } from "./note-analytics-sheet";

type StatusFilter = "all" | "draft" | "published";
type SortKey = "updated-desc" | "updated-asc" | "title-asc" | "title-desc";

const SORT_OPTIONS: { key: SortKey; label: string; sorting: SortingState }[] = [
  { key: "updated-desc", label: "Updated (newest)", sorting: [{ id: "updatedAt", desc: true }] },
  { key: "updated-asc", label: "Updated (oldest)", sorting: [{ id: "updatedAt", desc: false }] },
  { key: "title-asc", label: "Title (A → Z)", sorting: [{ id: "title", desc: false }] },
  { key: "title-desc", label: "Title (Z → A)", sorting: [{ id: "title", desc: true }] },
];

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function matchesStatus(p: WorkspacePageSummary, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  return noteStatusLabel(p.visibility).toLowerCase() === filter;
}

export function NotesTable({
  workspaceId,
  initialData,
}: {
  workspaceId: string;
  initialData: WorkspacePageSummary[];
}) {
  const { data: notes = initialData } = useWorkspaceNotes(workspaceId, initialData);
  const rename = useRenameNote(workspaceId);
  const remove = useDeleteNote(workspaceId);
  const [renameTarget, setRenameTarget] = useState<WorkspacePageSummary | null>(null);
  const [draft, setDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WorkspacePageSummary | null>(null);
  const [analyticsTarget, setAnalyticsTarget] = useState<WorkspacePageSummary | null>(null);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("updated-desc");
  const sorting = useMemo(
    () => SORT_OPTIONS.find((o) => o.key === sortKey)?.sorting ?? [],
    [sortKey],
  );
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const filtered = useMemo(
    () => notes.filter((n) => matchesStatus(n, status)),
    [notes, status],
  );

  const counts = useMemo(
    () => ({
      all: notes.length,
      draft: notes.filter((n) => noteStatusLabel(n.visibility) === "Draft").length,
      published: notes.filter((n) => noteStatusLabel(n.visibility) === "Published").length,
    }),
    [notes],
  );

  const columns: ColumnDef<WorkspacePageSummary>[] = useMemo(
    () => [
      {
        accessorKey: "title",
        header: "Title",
        cell: ({ row }) => (
          <Link
            href={`/note/${row.original.id}`}
            onClick={() =>
              track(EVENTS.NOTES_OPEN, { note_id: row.original.id, from: "table" })
            }
            className="font-bold hover:underline underline-offset-4"
          >
            {row.original.title}
          </Link>
        ),
      },
      {
        accessorKey: "projectName",
        header: "Project",
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.projectName}</span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorFn: (row) => noteStatusLabel(row.visibility),
        cell: ({ row }) => (
          <StatusBadge status={noteStatusLabel(row.original.visibility)} />
        ),
      },
      {
        accessorKey: "visibility",
        header: "Visibility",
        cell: ({ row }) => <VisibilityBadge visibility={row.original.visibility} />,
      },
      {
        id: "owner",
        header: "Owner",
        accessorFn: (row) => row.creator?.name ?? "",
        cell: ({ row }) => <OwnerCell creator={row.original.creator} />,
      },
      {
        id: "reviewers",
        header: "Reviewers",
        accessorFn: (row) => row.sharedCount,
        cell: ({ row }) => <ReviewersCell count={row.original.sharedCount} />,
      },
      {
        accessorKey: "updatedAt",
        header: "Updated",
        cell: ({ row }) => (
          <span className="text-muted-foreground">{formatUpdated(row.original.updatedAt)}</span>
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
                      href={`/note/${row.original.id}`}
                      aria-label="Open"
                      onClick={() =>
                        track(EVENTS.NOTES_OPEN, {
                          note_id: row.original.id,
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
    [remove],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.key === sortKey)?.label ?? "Sort";

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-2 px-4 lg:px-6">
        <Label htmlFor="notes-status-selector" className="sr-only">
          Status
        </Label>
        <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
          <SelectTrigger className="flex w-fit @4xl/main:hidden" size="sm" id="notes-status-selector">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All ({counts.all})</SelectItem>
            <SelectItem value="draft">Drafts ({counts.draft})</SelectItem>
            <SelectItem value="published">Published ({counts.published})</SelectItem>
          </SelectContent>
        </Select>
        <ToggleGroup
          type="single"
          value={status}
          onValueChange={(v) => v && setStatus(v as StatusFilter)}
          variant="outline"
          size="sm"
          className="hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:bg-muted-foreground/30 **:data-[slot=badge]:px-1 @4xl/main:flex"
        >
          <ToggleGroupItem value="all">
            All <Badge variant="secondary">{counts.all}</Badge>
          </ToggleGroupItem>
          <ToggleGroupItem value="draft">
            Drafts <Badge variant="secondary">{counts.draft}</Badge>
          </ToggleGroupItem>
          <ToggleGroupItem value="published">
            Published <Badge variant="secondary">{counts.published}</Badge>
          </ToggleGroupItem>
        </ToggleGroup>
        <div className="flex items-center gap-2">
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
          <CreateProjectDialog workspaceId={workspaceId} label="New note" mode="notes" />
        </div>
      </div>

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
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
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
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-sm text-muted-foreground">
                    No notes yet. Create one above.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 px-4 lg:px-6">
        <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
          {filtered.length} of {notes.length} note{notes.length === 1 ? "" : "s"}
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden items-center gap-2 lg:flex">
            <Label htmlFor="notes-rows-per-page" className="text-sm font-medium">
              Rows per page
            </Label>
            <Select
              value={`${pagination.pageSize}`}
              onValueChange={(v) =>
                setPagination((p) => ({ ...p, pageSize: Number(v), pageIndex: 0 }))
              }
            >
              <SelectTrigger size="sm" className="w-20" id="notes-rows-per-page">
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
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(table.getPageCount(), 1)}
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

      <Dialog open={Boolean(renameTarget)} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename note</DialogTitle>
            <DialogDescription>Pick a new title for this note.</DialogDescription>
          </DialogHeader>
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={!renameTarget || !draft.trim() || rename.isPending}
              onClick={() => {
                if (!renameTarget) return;
                rename.mutate(
                  { pageId: renameTarget.id, title: draft.trim() },
                  {
                    onSuccess: () => {
                      toast.success("Renamed");
                      setRenameTarget(null);
                    },
                    onError: (e) => toast.error(e.message),
                  },
                );
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={deleteTarget ? `Delete note "${deleteTarget.title}"?` : "Delete note?"}
        description="The note and its blocks are removed. This action can't be undone."
        actionLabel="Delete note"
        typeToConfirm={
          deleteTarget ? { value: deleteTarget.title, label: "note title" } : undefined
        }
        onConfirm={() => {
          if (!deleteTarget) return;
          return new Promise<void>((resolve) => {
            remove.mutate(deleteTarget.id, {
              onSuccess: () => {
                toast.success("Note deleted");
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
      <NoteAnalyticsSheet
        open={analyticsTarget !== null}
        onOpenChange={(o) => !o && setAnalyticsTarget(null)}
        note={analyticsTarget}
      />
    </div>
  );
}
