"use client";

import { Check, Copy } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { track } from "@/lib/analytics/posthog";
import {
  publishTransformationAction,
  unpublishTransformationAction,
} from "../actions/transformer-actions";
import type { Transformation } from "../types";

export interface ShareTransformationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transformation: Transformation;
  onUpdate: (t: Transformation) => void;
}

export function ShareTransformationDialog({
  open,
  onOpenChange,
  transformation,
  onUpdate,
}: ShareTransformationDialogProps) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const isPublished = Boolean(transformation.publicSlug);
  const url = isPublished
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/t/${transformation.publicSlug}`
    : "";

  async function handlePublish() {
    setBusy(true);
    const r = await publishTransformationAction(transformation.id);
    setBusy(false);
    if (!r.success) {
      toast.error(r.message);
      return;
    }
    onUpdate(r.data);
    track("transformer.share", { transformationId: transformation.id, action: "publish" });
    toast.success("Published");
  }

  async function handleUnpublish() {
    setBusy(true);
    const r = await unpublishTransformationAction(transformation.id);
    setBusy(false);
    if (!r.success) {
      toast.error(r.message);
      return;
    }
    onUpdate(r.data);
    track("transformer.share", { transformationId: transformation.id, action: "unpublish" });
    toast.success("Unpublished");
  }

  async function handleCopy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share this transformation</DialogTitle>
          <DialogDescription>
            {isPublished
              ? "Anyone with the link can view this transformation."
              : "Publish to get a shareable link."}
          </DialogDescription>
        </DialogHeader>

        {isPublished ? (
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="share-url">Public link</Label>
              <div className="flex items-center gap-2">
                <Input id="share-url" value={url} readOnly onClick={(e) => e.currentTarget.select()} />
                <Button size="icon" variant="outline" onClick={handleCopy} aria-label="Copy">
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="ghost"
                onClick={handleUnpublish}
                disabled={busy}
                className="text-destructive hover:text-destructive"
              >
                Unpublish
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={handlePublish} disabled={busy}>
              {busy ? "Publishing…" : "Publish"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
