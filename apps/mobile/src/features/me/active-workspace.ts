import type { MembershipSummary, MeResponse } from "./api";

/**
 * Mobile v1 picks the first membership as the active workspace. Real
 * workspace switching lands after auth-callback + core CRUD are green;
 * kept here so screens have one authoritative helper to call.
 */
export function resolveActiveMembership(
  me: MeResponse | undefined,
): MembershipSummary | undefined {
  return me?.memberships[0];
}
