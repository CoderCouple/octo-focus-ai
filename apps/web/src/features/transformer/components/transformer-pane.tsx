"use client";

import { Plus, Wand2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProjectTransformations } from "../hooks/use-transformer";
import { OUTPUT_META } from "../lib/output-meta";
import { NewTransformationDialog } from "./new-transformation-dialog";

export interface TransformerPaneProps {
  projectId: string;
  workspaceId: string;
}

export function TransformerPane({ projectId, workspaceId }: TransformerPaneProps) {
  const { data: rows = [] } = useProjectTransformations(projectId);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="bg-background flex h-full flex-col">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <div className="text-foreground flex items-center gap-2 text-sm font-medium">
          <Wand2 className="size-4" />
          Transformer
        </div>
        <Button size="sm" variant="ghost" onClick={() => setDialogOpen(true)}>
          <Plus className="size-3.5" />
          New
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto p-3">
        {rows.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/transformer/${r.id}`}
                  className="border-border bg-card hover:border-foreground/40 block rounded-lg border p-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-medium">{r.title}</p>
                    {(() => {
                      const meta = OUTPUT_META[r.outputKind];
                      const Icon = meta.icon;
                      return (
                        <Badge variant="outline" className="shrink-0 gap-1 text-[10px]">
                          <Icon className="size-2.5" />
                          {meta.label}
                        </Badge>
                      );
                    })()}
                  </div>
                  <div className="text-muted-foreground mt-2 flex items-center justify-between text-[10px]">
                    <span className="capitalize">{r.sourceKind}</span>
                    <span
                      className={
                        r.status === "failed"
                          ? "text-destructive"
                          : r.status === "running" || r.status === "pending"
                            ? "text-foreground/70"
                            : ""
                      }
                    >
                      {r.status}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <NewTransformationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        workspaceId={workspaceId}
        projectId={projectId}
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 py-12 text-center text-sm">
      <div className="bg-muted grid size-10 place-items-center rounded-full">
        <Wand2 className="size-5" />
      </div>
      <p className="font-medium">No transformations yet</p>
      <p className="max-w-xs">
        Turn a source into a quiz, flashcards, an infographic, a mind map, or a summary.
      </p>
    </div>
  );
}
