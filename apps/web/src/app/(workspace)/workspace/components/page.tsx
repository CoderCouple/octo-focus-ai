import { listWorkspaceComponentsApi } from "@/features/components/api/saved-components-api";
import { ComponentsStats } from "@/features/components/components/components-stats";
import { ComponentsTable } from "@/features/components/components/components-table";
import { deriveComponentsStats } from "@/features/components/lib/derive-components-stats";
import {
  getActiveWorkspaceIdCookie,
  resolveActiveMembership,
} from "@/features/workspaces";
import { getMeApi } from "@/features/workspaces/api/workspaces-api";

export default async function ComponentsPage() {
  const me = await getMeApi();
  const activeId = await getActiveWorkspaceIdCookie();
  const active = resolveActiveMembership(me.memberships, activeId);
  if (!active) return null;
  const workspaceId = active.workspace.id;

  let components: Awaited<ReturnType<typeof listWorkspaceComponentsApi>>;
  try {
    components = await listWorkspaceComponentsApi(workspaceId);
  } catch {
    components = [];
  }
  const stats = deriveComponentsStats(components);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <ComponentsStats stats={stats} />
          <ComponentsTable workspaceId={workspaceId} initialData={components} />
        </div>
      </div>
    </div>
  );
}
