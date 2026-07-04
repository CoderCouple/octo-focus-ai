import { TransformationsTable } from "@/features/transformer/components/transformations-table";
import { TransformerStats } from "@/features/transformer/components/transformer-stats";
import { listWorkspaceTransformationsAction } from "@/features/transformer";
import { deriveTransformerStats } from "@/features/transformer/lib/derive-transformer-stats";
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
  const stats = deriveTransformerStats(rows);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <TransformerStats stats={stats} />
          <TransformationsTable workspaceId={workspaceId} initialData={rows} />
        </div>
      </div>
    </div>
  );
}
