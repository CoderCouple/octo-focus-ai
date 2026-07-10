import { notFound } from "next/navigation";
import { getSavedComponentApi } from "@/features/components/api/saved-components-api";
import { ComponentStudio } from "@/features/components";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Focus route for editing an existing saved component. Hydrates the
 * Studio with the fetched SavedComponent so the code, title, and
 * language load into the editor immediately.
 */
export default async function ComponentDetailPage({ params }: PageProps) {
  const { id } = await params;

  let saved;
  try {
    saved = await getSavedComponentApi(id);
  } catch {
    notFound();
  }
  if (!saved) notFound();

  return <ComponentStudio workspaceId={saved.workspaceId} initial={saved} />;
}
