/**
 * Two visual variants of the author card:
 *   - "inline" — thin row under the article header (SL avatar · name ·
 *     tagline · Follow), matches design screen 1.
 *   - "boxed"  — bordered card sitting between counters row and the
 *     "More from" list, matches design screen 2.
 * Both fetch profile via getUserProfileApi and share the Follow logic.
 */
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "@octofocus/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  followUserApi,
  getUserProfileApi,
  unfollowUserApi,
} from "../api/follows-api";
import { AuthWall } from "./auth-wall";

interface AuthorCardProps {
  authorId: string;
  isAuthenticated: boolean;
  currentUserId: string | null;
  publicUrl: string;
  variant: "inline" | "boxed";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AuthorCard({
  authorId,
  isAuthenticated,
  currentUserId,
  publicUrl,
  variant,
}: AuthorCardProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getUserProfileApi(authorId)
      .then((p) => !cancelled && setProfile(p))
      .catch(() => {
        // Non-fatal — hide the card if profile is unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, [authorId]);

  if (!profile) return null;

  const isSelf = currentUserId === authorId;
  const following = !!profile.isFollowedByViewer;

  const toggleFollow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const next = following
        ? await unfollowUserApi(authorId)
        : await followUserApi(authorId);
      setProfile(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Follow failed.");
    } finally {
      setBusy(false);
    }
  };

  const followButton = (
    <Button
      size="sm"
      variant={following ? "outline" : "default"}
      onClick={isAuthenticated && !isSelf ? toggleFollow : undefined}
      disabled={busy || isSelf}
      className="min-w-[72px]"
    >
      {isSelf ? "You" : following ? "Following" : "Follow"}
    </Button>
  );

  if (variant === "inline") {
    return (
      <div className="border-y flex items-center gap-3 py-3">
        <Avatar className="size-8">
          {profile.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt={profile.name} /> : null}
          <AvatarFallback className="text-[11px] font-semibold">
            {initials(profile.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="text-foreground text-sm font-medium leading-tight">{profile.name}</div>
          <div className="text-muted-foreground truncate text-xs">
            Building OctoFocusAI · {profile.followerCount.toLocaleString()} followers
          </div>
        </div>
        {isAuthenticated ? (
          followButton
        ) : (
          <AuthWall action="follow this author" returnTo={publicUrl}>
            {followButton}
          </AuthWall>
        )}
      </div>
    );
  }

  return (
    <div className="border-border flex items-center gap-4 rounded border p-4">
      <Avatar className="size-12">
        {profile.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt={profile.name} /> : null}
        <AvatarFallback className="text-sm font-semibold">
          {initials(profile.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="text-foreground text-base font-semibold">{profile.name}</div>
        <div className="text-muted-foreground text-sm leading-snug">
          {profile.bio ??
            "Building OctoFocusAI — notes, canvas and agents in one workspace. Writes about AI infrastructure and the tools around it."}
        </div>
      </div>
      {isAuthenticated ? (
        followButton
      ) : (
        <AuthWall action="follow this author" returnTo={publicUrl}>
          {followButton}
        </AuthWall>
      )}
    </div>
  );
}
