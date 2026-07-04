import { notFound } from "next/navigation";
import { FocusDwellTracker } from "@/components/analytics/focus-dwell-tracker";
import { extractDsl } from "@/features/canvas";
import { listProjectCanvasesApi } from "@/features/canvas/api/canvases-api";
import { listProjectNotesApi } from "@/features/notes/api/notes-api";
import { getProjectApi } from "@/features/projects/api/projects-api";
import { getProjectPanePrefApi } from "@/features/projects/api/pane-pref-api";
import { getMeApi } from "@/features/workspaces/api/workspaces-api";
import { ProjectSplitView } from "./_components/project-split-view";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}

export default async function ProjectDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { mode } = await searchParams;

  let project;
  try {
    project = await getProjectApi(id);
  } catch {
    notFound();
  }

  const [pages, canvases, me, panePref] = await Promise.all([
    listProjectNotesApi(id),
    listProjectCanvasesApi(id),
    getMeApi(),
    getProjectPanePrefApi(id).catch(() => ({ pane: null as string | null })),
  ]);
  const workspaceSlug =
    me.memberships.find((m) => m.workspace.id === project.workspaceId)?.workspace.slug ?? "";

  // New projects always have a note AND canvas (createProjectAction seeds
  // both). Legacy projects may still have only one pane; the split view
  // tolerates nulls so they stay viewable.
  const page = pages[0] ?? null;
  const canvas = canvases[0] ?? null;
  const initialDsl = canvas ? extractDsl(canvas.diagramSchema) : "";

  return (
    <>
    <FocusDwellTracker resource="project" resourceId={project.id} />
    <ProjectSplitView
      project={project}
      page={page}
      canvas={canvas}
      initialDsl={initialDsl}
      workspaceSlug={workspaceSlug}
      initialMode={mode}
      initialPanePref={panePref.pane}
    />
    </>
  );
}
