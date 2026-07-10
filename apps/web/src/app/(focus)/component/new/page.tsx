import { ComponentStudio } from "@/features/components";
import {
  getActiveWorkspaceIdCookie,
  resolveActiveMembership,
} from "@/features/workspaces";
import { getMeApi } from "@/features/workspaces/api/workspaces-api";

/**
 * Focus route for a fresh Component Studio session. Matches the
 * /note/[id] and /canvas/[id] pattern — full-viewport editor, no
 * sidebar. Save flow inside the Studio creates the SavedComponent and
 * moves the URL forward (still handled inside the Studio's imperative
 * save handler).
 */
export default async function NewComponentPage() {
  const me = await getMeApi();
  const activeId = await getActiveWorkspaceIdCookie();
  const active = resolveActiveMembership(me.memberships, activeId);
  if (!active) return null;
  return <ComponentStudio workspaceId={active.workspace.id} />;
}
