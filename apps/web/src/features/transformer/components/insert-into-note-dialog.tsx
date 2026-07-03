"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspaceNotes } from "@/features/notes";
import { track } from "@/lib/analytics/posthog";
import { insertTransformationIntoNoteAction } from "../actions/insert-into-note";
import type { Transformation } from "../types";

export interface InsertIntoNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  transformation: Transformation;
}

export function InsertIntoNoteDialog({
  open,
  onOpenChange,
  workspaceId,
  transformation,
}: InsertIntoNoteDialogProps) {
  const { data: notes = [] } = useWorkspaceNotes(workspaceId);
  const [pageId, setPageId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [insertedNote, setInsertedNote] = useState<{ id: string; title: string } | null>(null);

  async function handleSubmit() {
    if (!pageId) {
      toast.error("Pick a note.");
      return;
    }
    setIsSubmitting(true);
    const r = await insertTransformationIntoNoteAction(pageId, transformation);
    setIsSubmitting(false);
    if (!r.success) {
      toast.error(r.message);
      return;
    }
    const note = notes.find((n) => n.id === pageId);
    setInsertedNote({ id: pageId, title: note?.title ?? "note" });
    track("transformer.insert_to_note", {
      transformationId: transformation.id,
      outputKind: transformation.outputKind,
      pageId,
    });
    toast.success("Added to note");
  }

  function handleClose() {
    setPageId("");
    setInsertedNote(null);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to note</DialogTitle>
          <DialogDescription>
            Insert this {transformation.outputKind} into a note in this workspace.
          </DialogDescription>
        </DialogHeader>

        {insertedNote ? (
          <div className="space-y-3">
            <p className="text-sm">
              Added to <span className="font-medium">{insertedNote.title}</span>.
            </p>
            <div className="flex items-center gap-2">
              <Button asChild size="sm">
                <Link href={`/note/${insertedNote.id}`}>Open note</Link>
              </Button>
              <Button size="sm" variant="ghost" onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-2">
              <Label htmlFor="xfm-target-note">Note</Label>
              <Select value={pageId} onValueChange={setPageId}>
                <SelectTrigger id="xfm-target-note">
                  <SelectValue placeholder="Pick a note" />
                </SelectTrigger>
                <SelectContent>
                  {notes.map((n) => (
                    <SelectItem key={n.id} value={n.id}>
                      {n.title}
                      <span className="text-muted-foreground ml-2 text-xs">
                        · {n.projectName}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={handleClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting || !pageId}>
                {isSubmitting ? "Adding…" : "Add to note"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
