/**
 * Follows + user-profile client fetchers. Same client-fetch pattern as
 * the engagement wrapper; keeps the token attach + BaseResponse unwrap
 * DRY per feature module.
 */
import type { UserProfile } from "@octofocus/shared";
import { env } from "@/lib/env";
import { unwrapBaseResponse } from "@/lib/api/base-response";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export interface RecentPostDto {
  id: string;
  title: string;
  publicSlug: string | null;
  publishedAt: string | null;
}

async function clientFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (!headers.has("content-type") && init.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  if (session) headers.set("authorization", `Bearer ${session.access_token}`);
  const res = await fetch(`${env.API_URL}${path}`, { ...init, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `${res.status}`;
    throw new Error(`OctoFocusAI API ${path} ${res.status}: ${message}`);
  }
  return unwrapBaseResponse<T>(body, path);
}

export function getUserProfileApi(userId: string): Promise<UserProfile> {
  return clientFetch<UserProfile>(`/users/${userId}/profile`);
}

export function getUserRecentPostsApi(userId: string): Promise<RecentPostDto[]> {
  return clientFetch<RecentPostDto[]>(`/users/${userId}/recent-posts`);
}

export function followUserApi(userId: string): Promise<UserProfile> {
  return clientFetch<UserProfile>(`/users/${userId}/follow`, { method: "POST" });
}

export function unfollowUserApi(userId: string): Promise<UserProfile> {
  return clientFetch<UserProfile>(`/users/${userId}/follow`, { method: "DELETE" });
}
