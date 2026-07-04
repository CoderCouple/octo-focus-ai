import { notFound } from "next/navigation";
import { PublicViewTracker } from "@/components/analytics/public-view-tracker";
import { fetchPublicBySlug, PublicResourceRenderer } from "@/features/public";

export const revalidate = 60;

export default async function PublicResourcePage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; slug: string }>;
}) {
  const { workspaceSlug, slug } = await params;
  const resource = await fetchPublicBySlug(workspaceSlug, slug);
  if (!resource) notFound();
  const kind = resource.kind === "canvas" ? "canvas" : "note";
  return (
    <>
      <PublicViewTracker
        kind={kind}
        resourceId={slug}
        extra={{ workspace_slug: workspaceSlug, resource_kind: resource.kind }}
      />
      <PublicResourceRenderer resource={resource} />
    </>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ workspaceSlug: string; slug: string }>;
}) {
  const { workspaceSlug, slug } = await params;
  const resource = await fetchPublicBySlug(workspaceSlug, slug);
  if (!resource) return {};
  const title =
    resource.kind === "project" ? resource.data.name : resource.data.title;
  return { title: `${title} · OctoFocusAI` };
}
