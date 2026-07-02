"use client";

import type { Canvas, Page, Project } from "@octofocus/shared";
import {
  ArrowLeft,
  Check,
  Cloud,
  Focus,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { FloatingAiLauncher } from "@/features/ai-chat";
import { CanvasPane, extractDslLanguage, extractSourceOpen } from "@/features/canvas";
import { ComposerPane } from "@/features/composer";
import type { ComposerBlock } from "@/features/composer";
import { ComponentsPane } from "@/features/components";
import { MeetingsPane } from "@/features/meetings";
import { TransformerPane } from "@/features/transformer";
import { NotesPane, type NotesEditorHandle } from "@/features/notes";
import {
  parsePanePref,
  renameProjectAction,
  serializePanePref,
  setProjectPanePrefAction,
  type PaneLayout,
  type PanePrefValue,
  type PaneType,
} from "@/features/projects";
import { SharePopover } from "@/features/sharing";
import { EditableTitle } from "@/components/editable-title";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PanePicker } from "./pane-picker";

interface ProjectSplitViewProps {
  project: Project;
  page: Page | null;
  canvas: Canvas | null;
  initialDsl: string;
  workspaceSlug: string;
  /**
   * Optional initial focus mode driven by `?mode=...` on the URL.
   * Accepts either the legacy tokens (`notes`, `both`, `canvas`,
   * `composer`) or the new pipe format `<paneA>|<paneB>|<layout>`.
   */
  initialMode?: string;
  /** Raw persisted preference string — parsed on the client. */
  initialPanePref?: string | null;
}

const DEFAULT_PREF: PanePrefValue = {
  paneA: "notes",
  paneB: "canvas",
  layout: "both",
};

/**
 * Pick the initial pane preference given the URL, persisted value,
 * and what actually exists in the project.
 */
function resolveInitialPref(
  urlMode: string | undefined,
  persisted: string | null | undefined,
  hasPage: boolean,
  hasCanvas: boolean,
): PanePrefValue {
  const raw = urlMode ?? persisted ?? null;
  const parsed = raw ? parsePanePref(raw) : null;
  const seed = parsed ?? DEFAULT_PREF;

  // Downgrade layout if the selected panes can't actually render
  // (e.g. someone points to a canvas that no longer exists).
  const aVisible = paneIsVisible(seed.paneA, hasPage, hasCanvas);
  const bVisible = paneIsVisible(seed.paneB, hasPage, hasCanvas);
  let layout: PaneLayout = seed.layout;
  if (layout === "A" && !aVisible) layout = bVisible ? "B" : "both";
  if (layout === "B" && !bVisible) layout = aVisible ? "A" : "both";

  return { paneA: seed.paneA, paneB: seed.paneB, layout };
}

function paneIsVisible(t: PaneType, hasPage: boolean, hasCanvas: boolean): boolean {
  if (t === "notes") return hasPage;
  if (t === "canvas") return hasCanvas;
  // Composer, meetings, and components are always mountable — the
  // pane renders its own empty state if there's nothing to show.
  return true;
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
  const [pref, setPrefState] = useState<PanePrefValue>(() =>
    resolveInitialPref(initialMode, initialPanePref, Boolean(page), Boolean(canvas)),
  );

  function setPref(next: PanePrefValue) {
    setPrefState(next);
    void setProjectPanePrefAction(project.id, serializePanePref(next));
  }

  const [projectName, setProjectName] = useState(project.name);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  /**
   * Holds the NotesEditor imperative handle (set via `onEditorReady`)
   * so sibling panes (canvas figure save, composer card drop) can
   * push blocks into the live editor. Null when notes isn't mounted.
   */
  const notesEditorHandleRef = useRef<NotesEditorHandle | null>(null);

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

  const showA = pref.layout === "A" || pref.layout === "both";
  const showB = pref.layout === "B" || pref.layout === "both";
  const notesIsMounted = pref.paneA === "notes" && showA ? true : pref.paneB === "notes" && showB;
  const canvasIsMounted =
    (pref.paneA === "canvas" && showA) || (pref.paneB === "canvas" && showB);
  // Only pass `onInsertFigureIntoNote` when BOTH the notes pane AND the
  // canvas pane are currently mounted — otherwise the button has
  // nowhere to insert into.
  const canvasCanInsertIntoNote = notesIsMounted && canvasIsMounted;

  function renderPane(kind: PaneType, side: "A" | "B") {
    if (kind === "notes") {
      if (!page) return <MissingPaneNotice label="This project has no note yet." />;
      return (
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
      );
    }
    if (kind === "canvas") {
      if (!canvas) return <MissingPaneNotice label="This project has no canvas yet." />;
      return (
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
            canvasCanInsertIntoNote ? handleInsertFigureIntoNote : undefined
          }
        />
      );
    }
    if (kind === "composer") {
      return (
        <ComposerPane
          projectId={project.id}
          onInsertBlock={notesIsMounted ? handleInsertComposerBlock : undefined}
        />
      );
    }
    if (kind === "meetings") {
      return <MeetingsPane projectId={project.id} workspaceId={project.workspaceId} />;
    }
    if (kind === "transformer") {
      return <TransformerPane projectId={project.id} workspaceId={project.workspaceId} />;
    }
    return <ComponentsPane projectId={project.id} workspaceId={project.workspaceId} />;
    void side; // reserved for future side-specific behavior
  }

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

        <PanePicker
          paneA={pref.paneA}
          paneB={pref.paneB}
          layout={pref.layout}
          onChange={setPref}
        />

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
         * Stable keys keep heavy embeds (tldraw, BlockNote) mounted
         * across layout toggles. Keys are pane-type-based so swapping
         * A → "canvas" doesn't accidentally remount an existing canvas
         * pane that was already on B.
         */}
        {showA ? (
          <div
            key={`A:${pref.paneA}`}
            className={showB ? "w-1/2 border-r" : "flex-1"}
          >
            {renderPane(pref.paneA, "A")}
          </div>
        ) : null}
        {showB ? (
          <div key={`B:${pref.paneB}`} className={showA ? "w-1/2" : "flex-1"}>
            {renderPane(pref.paneB, "B")}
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

function MissingPaneNotice({ label }: { label: string }) {
  return (
    <div className="text-muted-foreground grid h-full place-items-center px-6 text-center text-sm">
      {label}
    </div>
  );
}
