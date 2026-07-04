import type { Workspace } from "@octofocus/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type Role = "OWNER" | "ADMIN" | "MEMBER";

export interface MeUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface MembershipSummary {
  membership: { id: string; role: Role; workspaceId: string };
  workspace: Pick<Workspace, "id" | "name" | "slug">;
}

export interface MeResponse {
  user: MeUser;
  memberships: MembershipSummary[];
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api.get<MeResponse>("/me"),
    staleTime: 5 * 60_000,
  });
}
