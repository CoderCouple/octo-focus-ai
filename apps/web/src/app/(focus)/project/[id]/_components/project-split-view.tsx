"use client";

import type { Canvas, Page, Project } from "@octofocus/shared";
import {
  ArrowLeft,
  Check,
  Cloud,
  Columns2,
  FileText,
  Focus,
  LayoutGrid,
  Loader2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { FloatingAiLauncher } from "@/features/ai-chat";
import { CanvasPane, extractDslLanguage, extractSourceOpen } from "@/features/canvas";
import { ComposerPane } from "@/features/composer";
import type { ComposerBlock } from "@/features/composer";
import { NotesPane, type NotesEditorHandle } from "@/features/notes";
import { renameProjectAction, setProjectPanePrefAction } from "@/features/projects";
import { SharePopover } from "@/features/sharing";
import { EditableTitle } from "@/components/editable-title";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Mode = "notes" | "both" | "canvas" | "composer";

interface ProjectSplitViewProps {
  project: Project;
  page: Page | null;
  canvas: Canvas | null;
  initialDsl: string;
  workspaceSlug: string;
  /**
   * Optional initial focus mode driven by `?mode=...` on the URL. The
   * notes/canvas list-view "New …" buttons set this so the user lands
   * on the pane that matches the button they clicked.
   */
  initialMode?: Mode;
  /**
   * Persisted per-user pane preference. Applied when no `initialMode`
   * URL param is present. Null → the split view falls back to its
   * heuristic (both if page+canvas, else whichever exists).
   */
  initialPanePref?: Mode | null;
}

export function ProjectSplitView({
  project,
  page,
  canvas,
  initialDsl,
  workspaceSlug,
  initialMode,
  initialPanePref,
}: ProjectSplitViewProps) {
  // Resolution order: URL `?mode=` > persisted per-user preference >
  // heuristic. Preference is only honored if the pane it names is
  // actually possible with the current project state (e.g. don't
  // resolve to canvas mode when the project has no canvas).
  function pickInitial(): Mode {
    if (initialMode) return initialMode;
    if (initialPanePref) {
      if (initialPanePref === "canvas" && !canvas) return "notes";
      if (initialPanePref === "both" && !(page && canvas)) return page ? "notes" : "canvas";
      if (initialPanePref === "composer" && !page) return canvas ? "canvas" : "notes";
      return initialPanePref;
    }
    return page && canvas ? "both" : page ? "notes" : "canvas";
  }
  const [mode, setModeState] = useState<Mode>(pickInitial);

  function setMode(next: Mode) {
    setModeState(next);
    void setProjectPanePrefAction(project.id, next);
  }
  const [projectName, setProjectName] = useState(project.name);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  /**
   * Holds the NotesEditor imperative handle (set via `onEditorReady`)
   * so CanvasPane's "Save & insert into note" button can push a
   * figure block straight into the live editor — no clipboard hop.
   * Null when the notes pane isn't mounted (canvas-only mode).
   */
  const notesEditorHandleRef = useRef<NotesEditorHandle | null>(null);
  const showNotesAndCanvas = mode === "both" && page && canvas;

  function handleInsertFigureIntoNote(figureId: string) {
    if (!notesEditorHandleRef.current) {
      toast.error("Open the notes pane to insert a figure there.");
      return;
    }
    notesEditorHandleRef.current.insertFigureBlock(figureId);
    toast.success("Figure inserted into note.");
  }

  function handleInsertComposerBlock(block: ComposerBlock) {
    if (!notesEditorHandleRef.current) {
      toast.error("Open the notes pane to drop this card there.");
      return;
    }
    notesEditorHandleRef.current.insertBlock(block);
    toast.success("Added to note.");
  }

  const handleRename = async (next: string) => {
    setProjectName(next);
    const result = await renameProjectAction(project.id, next);
    if (!result.success) toast.error(result.message);
  };

  const handleSave = async () => {
    setSaveState("saving");
    if (projectName !== project.name) {
      const result = await renameProjectAction(project.id, projectName);
      if (!result.success) {
        setSaveState("idle");
        toast.error(result.message);
        return;
      }
    }
    setSaveState("saved");
    toast.success("All changes saved");
    setTimeout(() => setSaveState("idle"), 2000);
  };

  const hasBoth = Boolean(page && canvas);
  const showNotes = hasBoth
    ? mode === "notes" || mode === "both" || mode === "composer"
    : Boolean(page);
  const showCanvas = hasBoth ? mode === "canvas" || mode === "both" : Boolean(canvas);
  const showComposer = mode === "composer" && Boolean(page);

  return (
    <div className="flex h-full flex-col">
      <header className="bg-card flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4">
        <div className="flex items-center gap-3">
          <div className="-ml-1 flex shrink-0 items-center gap-1">
            <Link
              href="/workspace/projects"
              aria-label="OctoFocusAI"
              className="bg-foreground text-background grid size-7 place-items-center rounded-md"
            >
              <Focus className="size-3.5" />
            </Link>
            <Link
              href="/workspace/projects"
              aria-label="Back"
              className="hover:bg-accent text-muted-foreground grid size-7 place-items-center rounded"
            >
              <ArrowLeft className="size-4" />
            </Link>
          </div>
          <EditableTitle
            value={projectName}
            onSave={handleRename}
            size="lg"
            placeholder="Untitled project"
          />
        </div>


        {hasBoth || page ? (
          <ToggleGroup
            type="single"
            value={mode}
            onValueChange={(v) => v && setMode(v as Mode)}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="notes" aria-label="Notes only">
              <FileText className="h-3.5 w-3.5" />
              Notes
            </ToggleGroupItem>
            {hasBoth ? (
              <ToggleGroupItem value="both" aria-label="Notes and canvas">
                <Columns2 className="h-3.5 w-3.5" />
                Both
              </ToggleGroupItem>
            ) : null}
            {hasBoth ? (
              <ToggleGroupItem value="canvas" aria-label="Canvas only">
                <LayoutGrid className="h-3.5 w-3.5" />
                Canvas
              </ToggleGroupItem>
            ) : null}
            {page ? (
              <ToggleGroupItem value="composer" aria-label="Notes and Composer">
                <Sparkles className="h-3.5 w-3.5" />
                Composer
              </ToggleGroupItem>
            ) : null}
          </ToggleGroup>
        ) : null}

        <div className="flex items-center justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5"
                onClick={handleSave}
                disabled={saveState === "saving"}
                aria-label="Save"
              >
                {saveState === "saving" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : saveState === "saved" ? (
                  <Check className="size-3.5" />
                ) : (
                  <Cloud className="size-3.5" />
                )}
                {saveState === "saved" ? "Saved" : "Save"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              Save — flush pending changes (notes and canvas also autosave)
            </TooltipContent>
          </Tooltip>
          <SharePopover
            resourceKind="project"
            resourceId={project.id}
            resourceTitle={project.name}
            initialVisibility={project.visibility}
            initialPublicSlug={project.publicSlug}
            workspaceSlug={workspaceSlug}
          />
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        {/*
         * Stable keys keep tldraw + BlockNote mounted across mode toggles.
         * Without them, React reconciles by sibling index — when one pane
         * disappears the other's index shifts and React unmounts/remounts it.
         */}
        {showNotes && page ? (
          <div
            key="notes"
            className={
              (showCanvas && canvas) || showComposer ? "w-1/2 border-r" : "flex-1"
            }
          >
            <NotesPane
              pageId={page.id}
              initialContent={page.document}
              initialSettings={page.settings ?? {}}
              noteTitle={page.title}
              initialVisibility={page.visibility}
              initialPublicSlug={page.publicSlug}
              workspaceSlug={workspaceSlug}
              workspaceId={project.workspaceId}
              onEditorReady={(handle) => {
                notesEditorHandleRef.current = handle;
              }}
            />
          </div>
        ) : null}
        {showComposer ? (
          <div key="composer" className="w-1/2">
            <ComposerPane
              projectId={project.id}
              onInsertBlock={handleInsertComposerBlock}
            />
          </div>
        ) : null}
        {showCanvas && canvas ? (
          <div key="canvas" className={showNotes && page ? "w-1/2" : "flex-1"}>
            <CanvasPane
              canvasId={canvas.id}
              initialDocument={canvas.document}
              initialDsl={initialDsl}
              initialLanguage={extractDslLanguage(canvas.diagramSchema)}
              initialSourceOpen={extractSourceOpen(canvas.diagramSchema)}
              canvasTitle={canvas.title}
              initialVisibility={canvas.visibility}
              initialPublicSlug={canvas.publicSlug}
              workspaceSlug={workspaceSlug}
              workspaceId={project.workspaceId}
              onInsertFigureIntoNote={
                showNotesAndCanvas ? handleInsertFigureIntoNote : undefined
              }
            />
          </div>
        ) : null}
      </div>
      <FloatingAiLauncher
        resourceKind="project"
        resourceId={project.id}
        resourceTitle={project.name}
      />
    </div>
  );
}
