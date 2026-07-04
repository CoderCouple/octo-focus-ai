import { ArrowLeft, Focus, Wand2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FocusDwellTracker } from "@/components/analytics/focus-dwell-tracker";
import { getTransformationApi } from "@/features/transformer/api/transformer-api";
import { TransformationDetail } from "@/features/transformer/components/transformation-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function FocusTransformationPage({ params }: PageProps) {
  const { id } = await params;

  let row;
  try {
    row = await getTransformationApi(id);
  } catch {
    notFound();
  }

  return (
    <div className="flex h-full flex-col">
      <FocusDwellTracker resource="transformer" resourceId={row.id} />
      <header className="bg-card flex h-12 shrink-0 items-center gap-3 border-b px-4">
        <div className="-ml-1 flex shrink-0 items-center gap-1">
          <Link
            href="/workspace/transformer"
            aria-label="OctoFocusAI"
            className="bg-foreground text-background grid size-7 place-items-center rounded-md"
          >
            <Focus className="size-3.5" />
          </Link>
          <Link
            href="/workspace/transformer"
            aria-label="Back"
            className="hover:bg-accent text-muted-foreground grid size-7 place-items-center rounded"
          >
            <ArrowLeft className="size-4" />
          </Link>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <Wand2 className="text-muted-foreground size-4" />
          <span>Transformer</span>
        </div>
      </header>
      <div className="flex-1 overflow-auto">
        <TransformationDetail initial={row} />
      </div>
    </div>
  );
}
