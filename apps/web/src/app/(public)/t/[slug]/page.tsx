import { Focus, Wand2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicViewTracker } from "@/components/analytics/public-view-tracker";
import { getPublicTransformationApi } from "@/features/transformer/api/transformer-api";
import { TransformationDetail } from "@/features/transformer/components/transformation-detail";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Public transformation share view. Renders the same TransformationDetail
 * component the authenticated route uses, in `readOnly` mode (no
 * Add-to-note or Share buttons, no polling since the row is definitely
 * terminal by the time it was published).
 */
export default async function PublicTransformationPage({ params }: PageProps) {
  const { slug } = await params;
  let row;
  try {
    row = await getPublicTransformationApi(slug);
  } catch {
    notFound();
  }
  if (!row) notFound();

  return (
    <div className="flex h-full min-h-screen flex-col">
      <PublicViewTracker
        kind="transformer"
        resourceId={slug}
        extra={{ output_kind: row.outputKind, title_chars: row.title.length }}
      />
      <header className="bg-card flex h-12 shrink-0 items-center gap-3 border-b px-4">
        <Link
          href="/"
          aria-label="OctoFocusAI"
          className="bg-foreground text-background grid size-7 place-items-center rounded-md"
        >
          <Focus className="size-3.5" />
        </Link>
        <div className="flex items-center gap-2 text-sm font-medium">
          <Wand2 className="text-muted-foreground size-4" />
          <span>Transformer</span>
          <span className="text-muted-foreground text-xs">· public</span>
        </div>
      </header>
      <div className="flex-1 overflow-auto">
        <TransformationDetail initial={row} readOnly />
      </div>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  try {
    const row = await getPublicTransformationApi(slug);
    return { title: `${row.title} · OctoFocusAI` };
  } catch {
    return {};
  }
}
