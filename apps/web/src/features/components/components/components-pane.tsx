"use client";

import { useQuery } from "@tanstack/react-query";
import { Blocks, ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { listProjectComponentsClientApi } from "../api/saved-components-client-api";
import type { SavedComponent } from "../types";

/**
 * Project-scoped components pane for the project split view. Lists
 * saved components whose `projectId` matches this project. Clicking
 * a card opens it in the component studio (workspace view).
 */
export interface ComponentsPaneProps {
  projectId: string;
  workspaceId: string;
}

export function ComponentsPane({ projectId, workspaceId: _workspaceId }: ComponentsPaneProps) {
  const { data: components = [] } = useQuery<SavedComponent[]>({
    queryKey: ["components", "project", projectId],
    queryFn: () => listProjectComponentsClientApi(projectId),
    enabled: Boolean(projectId),
  });

  return (
    <div className="bg-background flex h-full flex-col">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <div className="text-foreground flex items-center gap-2 text-sm font-medium">
          <Blocks className="size-4" />
          Components
        </div>
        <Button asChild size="sm" variant="ghost">
          <Link href="/workspace/components">
            <Plus className="size-3.5" />
            Studio
          </Link>
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto p-3">
        {components.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="space-y-2">
            {components.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/workspace/components/${c.id}`}
                  className="border-border bg-card hover:border-foreground/40 block rounded-lg border p-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-medium">{c.title}</p>
                    <span className="text-muted-foreground text-[10px] uppercase">
                      {c.language}
                    </span>
                  </div>
                  {c.description ? (
                    <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                      {c.description}
                    </p>
                  ) : null}
                  <div className="text-muted-foreground mt-2 flex items-center justify-between text-[10px]">
                    <span>
                      {new Date(c.updatedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <ExternalLink className="size-3" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 py-12 text-center text-sm">
      <div className="bg-muted grid size-10 place-items-center rounded-full">
        <Blocks className="size-5" />
      </div>
      <p className="font-medium">No components yet</p>
      <p className="max-w-xs">
        Save a component from the studio into this project to see it here.
      </p>
    </div>
  );
}
