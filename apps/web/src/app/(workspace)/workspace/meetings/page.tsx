import { listWorkspaceMeetingsApi } from "@/features/meetings/api/meetings-api";
import { MeetingsStats } from "@/features/meetings/components/meetings-stats";
import { MeetingsTable } from "@/features/meetings/components/meetings-table";
import { deriveMeetingsStats } from "@/features/meetings/lib/derive-meetings-stats";
import {
  getActiveWorkspaceIdCookie,
  resolveActiveMembership,
} from "@/features/workspaces";
import { getMeApi } from "@/features/workspaces/api/workspaces-api";

export default async function MeetingsPage() {
  const me = await getMeApi();
  const activeId = await getActiveWorkspaceIdCookie();
  const active = resolveActiveMembership(me.memberships, activeId);
  if (!active) return null;
  const workspaceId = active.workspace.id;

  let meetings: Awaited<ReturnType<typeof listWorkspaceMeetingsApi>>;
  try {
    meetings = await listWorkspaceMeetingsApi(workspaceId);
  } catch {
    meetings = [];
  }
  const stats = deriveMeetingsStats(meetings);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <MeetingsStats stats={stats} />
          <MeetingsTable workspaceId={workspaceId} initialData={meetings} />
        </div>
      </div>
    </div>
  );
}
