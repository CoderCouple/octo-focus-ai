"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useWorkspaceComposers } from "../hooks/use-composers";
import type { WorkspaceCompositionSummary } from "../types";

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

  const empty = useMemo(() => rows.length === 0, [rows]);

  if (empty) {
    return (
      <div className="border-border bg-card mx-4 flex flex-col items-center gap-2 rounded-lg border p-12 text-center lg:mx-6">
        <div className="bg-muted grid size-10 place-items-center rounded-full">
          <Sparkles className="size-5" />
        </div>
        <p className="font-medium">No compositions yet</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          Open a project, switch to the Composer pane, and ask a question. Compositions appear here as
          you use them.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 lg:px-6">
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-foreground/5 sticky top-0 z-10">
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead className="w-32">Messages</TableHead>
              <TableHead className="w-32">Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link
                    href={`/composer/${row.id}`}
                    className="font-bold hover:underline underline-offset-4"
                  >
                    {row.projectName}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{row.messageCount}</TableCell>
                <TableCell className="text-muted-foreground">
                  {formatUpdated(row.updatedAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
