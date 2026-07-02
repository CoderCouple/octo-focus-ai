import { TransformationsTable } from "@/features/transformer/components/transformations-table";
import { listWorkspaceTransformationsAction } from "@/features/transformer";
import {
  getActiveWorkspaceIdCookie,
  resolveActiveMembership,
} from "@/features/workspaces";
import { getMeApi } from "@/features/workspaces/api/workspaces-api";

export default async function TransformerPage() {
  const me = await getMeApi();
  const activeId = await getActiveWorkspaceIdCookie();
  const active = resolveActiveMembership(me.memberships, activeId);
  if (!active) return null;
  const workspaceId = active.workspace.id;

  const result = await listWorkspaceTransformationsAction(workspaceId);
  const rows = result.success ? result.data : [];

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <TransformationsTable workspaceId={workspaceId} initialData={rows} />
        </div>
      </div>
    </div>
  );
}
