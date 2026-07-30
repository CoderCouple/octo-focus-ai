/**
 * Notes flavour of the reusable AnalyticsSheet. Handles the
 * notes-specific concerns:
 *   - fetches live engagement from /pages/:id/engagement
 *   - fills the stat grid with vote/highlight/comment counts
 *   - builds a deterministic placeholder series keyed on the note id
 *   - renders visibility / created / updated / public-share fields
 *     inside the freeform `children` slot
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import type { PageEngagementSummary } from "@octofocus/shared";
import {
  AnalyticsField,
  AnalyticsSheet,
  type AnalyticsRangeOption,
  type AnalyticsSeriesPoint,
} from "@/components/analytics-sheet";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { getPageEngagementApi } from "../api/engagement-api";
import { noteStatusLabel } from "../lib/derive-notes-stats";
import type { WorkspacePageSummary } from "../types";

export type AnalyticsRange = "1d" | "7d" | "30d" | "6mo" | "1y";

const RANGE_OPTIONS: AnalyticsRangeOption<AnalyticsRange>[] = [
  { value: "1d", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "6mo", label: "Last 6 months" },
  { value: "1y", label: "Last year" },
];

export interface NoteAnalyticsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note: WorkspacePageSummary | null;
}

export function NoteAnalyticsSheet({
  open,
  onOpenChange,
  note,
}: NoteAnalyticsSheetProps) {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [engagement, setEngagement] = useState<PageEngagementSummary | null>(null);

  useEffect(() => {
    if (!note) return;
    let cancelled = false;
    getPageEngagementApi(note.id)
      .then((s) => !cancelled && setEngagement(s))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [note?.id]);

  const series = useSyntheticSeries(note, range);
  const trendPct = useMemo(() => computeTrendPercent(series), [series]);

  if (!note) return null;

  return (
    <AnalyticsSheet
      open={open}
      onOpenChange={onOpenChange}
      title={note.title || "Untitled note"}
      description="Reader activity + engagement for this note."
      range={range}
      onRangeChange={setRange}
      rangeOptions={RANGE_OPTIONS}
      series={series}
      trend={{
        percent: trendPct,
        hint: (
          <>
            Placeholder series based on this row&apos;s timestamps. Real view
            + interaction counts land once PostHog aggregation is on.
          </>
        ),
      }}
      stats={[
        // Row 1 — vote-related
        { label: "Upvotes", value: engagement?.upvoteCount ?? 0 },
        { label: "Downvotes", value: engagement?.downvoteCount ?? 0 },
        {
          label: "Net applause",
          value: engagement?.applauseCount ?? 0,
          hint: "upvotes − downvotes",
        },
        // Row 2 — reach + engagement
        { label: "Views", value: engagement?.viewCount ?? 0 },
        { label: "Highlights", value: engagement?.highlightCount ?? 0 },
        { label: "Comments", value: engagement?.commentCount ?? 0 },
      ]}
    >
      <div className="grid grid-cols-2 gap-4">
        <AnalyticsField label="Visibility">
          <Badge variant="outline" className="capitalize">
            {note.visibility}
          </Badge>
        </AnalyticsField>
        <AnalyticsField label="Status">
          <Badge
            variant={noteStatusLabel(note.visibility) === "Published" ? "default" : "secondary"}
          >
            {noteStatusLabel(note.visibility)}
          </Badge>
        </AnalyticsField>
        <AnalyticsField label="Created">{formatFull(note.createdAt)}</AnalyticsField>
        <AnalyticsField label="Updated">{formatFull(note.updatedAt)}</AnalyticsField>
      </div>
      {note.publicSlug ? (
        <div className="mt-4">
          <Label className="text-muted-foreground mb-1 block text-xs font-normal">
            Public share
          </Label>
          <a
            href={`/p/${note.publicSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            /p/{note.publicSlug}
          </a>
        </div>
      ) : null}
    </AnalyticsSheet>
  );
}

function formatFull(iso: Date | string): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Deterministic placeholder series keyed off the note's id + chosen
 * range. Bucket count changes with the range so the chart granularity
 * feels appropriate ("last 24h" → 24 hourly buckets, "last year" →
 * 12 monthly ones).
 */
function useSyntheticSeries(
  note: WorkspacePageSummary | null,
  range: AnalyticsRange,
): AnalyticsSeriesPoint[] {
  return useMemo(() => {
    if (!note) return [];
    const seed = note.id.charCodeAt(4) || 3;
    const buckets = bucketsFor(range);
    const publishedBoost = note.publicSlug ? 30 : 0;
    return buckets.map((label, i) => {
      const base = 40 + i * (range === "1d" ? 2 : 10);
      const noise = ((seed * (i + 1)) % 40) - 20;
      const views = Math.max(5, base + noise + publishedBoost);
      const interactions = Math.max(1, Math.floor(views * 0.4 + ((seed + i) % 12) - 6));
      return { bucket: label, views, interactions };
    });
  }, [note, range]);
}

function bucketsFor(range: AnalyticsRange): string[] {
  switch (range) {
    case "1d":
      return Array.from({ length: 24 }, (_, i) => `${i}:00`);
    case "7d":
      return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    case "30d":
      return Array.from({ length: 30 }, (_, i) => `D${i + 1}`);
    case "1y":
      return [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
    case "6mo":
    default:
      return ["Feb", "Mar", "Apr", "May", "Jun", "Jul"];
  }
}

function computeTrendPercent(series: AnalyticsSeriesPoint[]): number {
  if (series.length < 2) return 0;
  const half = Math.floor(series.length / 2);
  const earlier =
    series.slice(0, half).reduce((a, b) => a + b.views + b.interactions, 0) || 1;
  const later =
    series.slice(half).reduce((a, b) => a + b.views + b.interactions, 0) || 1;
  const delta = ((later - earlier) / earlier) * 100;
  return Math.round(delta * 10) / 10;
}
