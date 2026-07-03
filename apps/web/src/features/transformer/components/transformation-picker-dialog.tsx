"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useWorkspaceTransformations } from "../hooks/use-transformer";
import { OUTPUT_META } from "../lib/output-meta";
import type { OutputKind, Transformation } from "../types";

export interface TransformationPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  /** Filter by output kind — if unset, shows all. */
  filterKind?: OutputKind;
  onPick: (transformation: Transformation) => void;
}

/**
 * Pick a completed transformation from the workspace and hand it
 * back to the caller. Used by the notes editor's slash-menu items
 * to insert an existing transformation as a block.
 *
 * Only succeeded transformations are pickable — running/failed rows
 * are hidden.
 */
export function TransformationPickerDialog({
  open,
  onOpenChange,
  workspaceId,
  filterKind,
  onPick,
}: TransformationPickerDialogProps) {
  const { data: rows = [], isLoading } = useWorkspaceTransformations(workspaceId);
  const [query, setQuery] = useState("");

  const filtered = rows.filter((r) => {
    if (r.status !== "succeeded") return false;
    if (filterKind && r.outputKind !== filterKind) return false;
    if (query.trim() && !r.title.toLowerCase().includes(query.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Insert {filterKind ? OUTPUT_META[filterKind].label.toLowerCase() : "transformation"}
          </DialogTitle>
          <DialogDescription>
            Pick one of your completed transformations from this workspace.
          </DialogDescription>
        </DialogHeader>

        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title…"
          autoFocus
        />

        <div className="max-h-80 overflow-y-auto">
          {isLoading ? (
            <div className="text-muted-foreground flex items-center justify-center py-8 text-sm">
              <Loader2 className="size-4 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              No matching transformations. Create one from the Transformer tab.
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(r);
                      onOpenChange(false);
                    }}
                    className="border-border hover:bg-accent w-full rounded-md border p-3 text-left transition-colors"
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
                    <p className="text-muted-foreground mt-1 text-[10px] capitalize">
                      {r.sourceKind} · {new Date(r.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
