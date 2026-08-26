import { ArrowLeft, Focus, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FocusDwellTracker } from "@/components/analytics/focus-dwell-tracker";
import { ComposerPane } from "@/features/composer";
import {
  getCompositionApi,
  listCompositionMessagesApi,
} from "@/features/composer/api/composers-api";
import { getProjectApi } from "@/features/projects/api/projects-api";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Focus view for a Composer thread — no notes pane, no split. Useful
 * for skimming or searching prior thread cards. The "Add to note"
 * affordance is intentionally hidden here since there's no adjacent
 * note; users get the in-project split view for that flow.
 */
export default async function FocusComposerPage({ params }: PageProps) {
  const { id } = await params;

  let composition;
  try {
    composition = await getCompositionApi(id);
  } catch {
    notFound();
  }
  const project = await getProjectApi(composition.projectId);
  const messages = await listCompositionMessagesApi(composition.id).catch(() => []);

  return (
    <div className="flex h-full flex-col">
      <FocusDwellTracker resource="composer" resourceId={composition.id} />
      <header className="bg-card flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4">
        <div className="flex items-center gap-3">
          <div className="hide-in-mobile-embed -ml-1 flex shrink-0 items-center gap-1">
            <Link
              href="/workspace/composer"
              aria-label="OctoFocusAI"
              className="bg-foreground text-background grid size-7 place-items-center rounded-md"
            >
              <Focus className="size-3.5" />
            </Link>
            <Link
              href="/workspace/composer"
              aria-label="Back"
              className="hover:bg-accent text-muted-foreground grid size-7 place-items-center rounded"
            >
              <ArrowLeft className="size-4" />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="text-muted-foreground size-4" />
            <span className="text-sm font-medium">Composer</span>
            <span className="text-muted-foreground text-sm">·</span>
            <Link
              href={`/project/${project.id}`}
              className="text-sm hover:underline underline-offset-4"
            >
              {project.name}
            </Link>
          </div>
        </div>
      </header>
      <div className="flex-1 overflow-hidden">
        <ComposerPane
          projectId={project.id}
          initialComposition={composition}
          initialMessages={messages}
        />
      </div>
    </div>
  );
}
