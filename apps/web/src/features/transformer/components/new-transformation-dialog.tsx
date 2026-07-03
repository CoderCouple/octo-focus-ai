"use client";

import {
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Network,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { uploadFileClientApi } from "../api/transformer-client-api";
import { useCreateTransformation, useTransformationTemplates } from "../hooks/use-transformer";
import { useWorkspaceCanvases } from "@/features/canvas";
import { useWorkspaceNotes } from "@/features/notes";
import type { CreateTransformationRequest, OutputKind, SourceKind } from "../types";

const OUTPUT_ICON: Record<OutputKind, LucideIcon> = {
  quiz: HelpCircle,
  flashcards: Layers,
  infographic: ImageIcon,
  mindmap: Network,
  markdown: FileText,
};

export interface NewTransformationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  /** Pre-fill the project attachment (when opened from the project pane). */
  projectId?: string;
}

export function NewTransformationDialog({
  open,
  onOpenChange,
  workspaceId,
  projectId,
}: NewTransformationDialogProps) {
  const router = useRouter();
  const { data: templates = [] } = useTransformationTemplates(workspaceId);
  const create = useCreateTransformation(workspaceId);

  const [templateId, setTemplateId] = useState<string>("");
  const [tab, setTab] = useState<SourceKind>("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [noteRefId, setNoteRefId] = useState<string>("");
  const [canvasRefId, setCanvasRefId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: notes = [] } = useWorkspaceNotes(workspaceId);
  const { data: canvases = [] } = useWorkspaceCanvases(workspaceId);

  // Default to Quiz on first template load.
  if (!templateId && templates.length > 0) {
    const preferred =
      templates.find((t) => t.outputKind === "quiz") ?? templates[0];
    if (preferred) setTemplateId(preferred.id);
  }

  // Stable output order: rich outputs first, then Summary.
  const orderedTemplates = [
    ...templates.filter((t) => t.outputKind !== "markdown"),
    ...templates.filter((t) => t.outputKind === "markdown"),
  ];

  function reset() {
    setText("");
    setUrl("");
    setFile(null);
    setIsSubmitting(false);
  }

  async function handleSubmit() {
    if (!templateId) {
      toast.error("Pick an output type.");
      return;
    }
    setIsSubmitting(true);
    try {
      let source: CreateTransformationRequest["source"];
      if (tab === "text") {
        if (!text.trim()) {
          toast.error("Paste some text to transform.");
          setIsSubmitting(false);
          return;
        }
        source = { kind: "text", text };
      } else if (tab === "url") {
        if (!url.trim()) {
          toast.error("Enter a URL.");
          setIsSubmitting(false);
          return;
        }
        source = { kind: "url", url };
      } else if (tab === "file") {
        if (!file) {
          toast.error("Choose a file.");
          setIsSubmitting(false);
          return;
        }
        const uploaded = await uploadFileClientApi(file);
        source = { kind: "file", fileText: uploaded.fileText, fileMeta: uploaded.fileMeta };
      } else if (tab === "note") {
        if (!noteRefId) {
          toast.error("Pick a note.");
          setIsSubmitting(false);
          return;
        }
        source = { kind: "note", refId: noteRefId };
      } else if (tab === "canvas") {
        if (!canvasRefId) {
          toast.error("Pick a canvas.");
          setIsSubmitting(false);
          return;
        }
        source = { kind: "canvas", refId: canvasRefId };
      } else {
        toast.error("This source type is coming soon.");
        setIsSubmitting(false);
        return;
      }

      const row = await create.mutateAsync({
        workspaceId,
        ...(projectId ? { projectId } : {}),
        templateId,
        source,
      });
      toast.success("Transformation started");
      onOpenChange(false);
      reset();
      router.push(`/transformer/${row.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create");
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New transformation</DialogTitle>
          <DialogDescription>
            Turn a source into a quiz, flashcards, an infographic, a mind map, or a summary.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5">
          <div className="grid gap-2">
            <Label>Output</Label>
            <RadioGroup
              value={templateId}
              onValueChange={setTemplateId}
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5"
            >
              {orderedTemplates.map((t) => {
                const Icon = OUTPUT_ICON[t.outputKind] ?? FileText;
                const selected = t.id === templateId;
                const fieldId = `xfm-output-${t.id}`;
                return (
                  <Label
                    key={t.id}
                    htmlFor={fieldId}
                    className={cn(
                      "border-border bg-card hover:border-foreground/40 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-accent relative flex cursor-pointer flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors",
                    )}
                  >
                    <RadioGroupItem id={fieldId} value={t.id} className="sr-only" />
                    <div
                      className={cn(
                        "bg-muted grid size-9 place-items-center rounded-md",
                        selected && "bg-foreground text-background",
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{t.name}</p>
                      <p className="text-muted-foreground line-clamp-2 text-xs font-normal">
                        {t.description}
                      </p>
                    </div>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>

          <div className="grid gap-2">
            <Label>Source</Label>
            <Tabs value={tab} onValueChange={(v) => setTab(v as SourceKind)}>
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="text">Text</TabsTrigger>
                <TabsTrigger value="url">URL</TabsTrigger>
                <TabsTrigger value="note">Note</TabsTrigger>
                <TabsTrigger value="canvas">Canvas</TabsTrigger>
                <TabsTrigger value="file">File</TabsTrigger>
              </TabsList>
              <TabsContent value="text" className="mt-3">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste an article, notes, or any text…"
                  rows={8}
                />
              </TabsContent>
              <TabsContent value="url" className="mt-3">
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                  type="url"
                />
                <p className="text-muted-foreground mt-2 text-xs">
                  Articles are fetched and extracted server-side. Video URL support is coming soon.
                </p>
              </TabsContent>
              <TabsContent value="note" className="mt-3 space-y-2">
                <Select value={noteRefId} onValueChange={setNoteRefId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pick a note from this workspace" />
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
                <p className="text-muted-foreground text-xs">
                  The note's markdown content is fed to the LLM.
                </p>
              </TabsContent>
              <TabsContent value="canvas" className="mt-3 space-y-2">
                <Select value={canvasRefId} onValueChange={setCanvasRefId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pick a canvas from this workspace" />
                  </SelectTrigger>
                  <SelectContent>
                    {canvases.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title}
                        <span className="text-muted-foreground ml-2 text-xs">
                          · {c.projectName}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-muted-foreground text-xs">
                  The canvas's DSL is fed to the LLM.
                </p>
              </TabsContent>
              <TabsContent value="file" className="mt-3 space-y-2">
                <Input
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <p className="text-muted-foreground text-xs">
                  Supported: PDF, DOCX, plain text, markdown. Extracted server-side; the file itself
                  is not stored.
                </p>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Starting…" : "Transform"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
