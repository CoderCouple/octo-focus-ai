import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MeetingsStats as MeetingsStatsModel } from "../lib/derive-meetings-stats";

interface Tile {
  key: keyof MeetingsStatsModel | "avgDuration";
  label: string;
  value: string;
  badge: string;
  badgeTrend: "up" | "down" | "flat";
  bold: string;
  hint: string;
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function formatHours(sec: number): string {
  if (sec <= 0) return "0m";
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatMinutes(sec: number): string {
  const m = Math.round(sec / 60);
  return `${m}m`;
}

function buildTiles(stats: MeetingsStatsModel): Tile[] {
  const audioPct = pct(stats.withAudio, stats.total);
  const avgSec =
    stats.withAudio > 0 ? Math.round(stats.totalDurationSec / stats.withAudio) : 0;

  return [
    {
      key: "total",
      label: "Meetings",
      value: stats.total.toLocaleString(),
      badge: stats.createdLast7d > 0 ? `+${stats.createdLast7d}` : "0",
      badgeTrend: stats.createdLast7d > 0 ? "up" : "flat",
      bold:
        stats.createdLast7d > 0
          ? `${stats.createdLast7d} new this week`
          : "No new meetings this week",
      hint: "All time across the workspace",
    },
    {
      key: "withAudio",
      label: "With recording",
      value: stats.withAudio.toLocaleString(),
      badge: `${audioPct}%`,
      badgeTrend: audioPct >= 60 ? "up" : "down",
      bold: audioPct >= 60 ? "Mostly recorded" : "Mostly notes-only",
      hint: "Have an uploaded audio blob",
    },
    {
      key: "avgDuration",
      label: "Avg length",
      value: formatMinutes(avgSec),
      badge: "avg",
      badgeTrend: "flat",
      bold:
        avgSec > 0 ? `~${formatMinutes(avgSec)} per meeting` : "No recordings yet",
      hint: "Mean audio duration",
    },
    {
      key: "totalDurationSec",
      label: "Total recorded",
      value: formatHours(stats.totalDurationSec),
      badge: `${stats.withAudio}`,
      badgeTrend: "flat",
      bold: `${formatHours(stats.totalDurationSec)} on record`,
      hint: "Sum of all recording lengths",
    },
  ];
}

export function MeetingsStats({ stats }: { stats: MeetingsStatsModel }) {
  const tiles = buildTiles(stats);
  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 lg:px-6 dark:*:data-[slot=card]:bg-card">
      {tiles.map((t) => {
        const TrendIcon =
          t.badgeTrend === "up"
            ? IconTrendingUp
            : t.badgeTrend === "down"
              ? IconTrendingDown
              : null;
        return (
          <Card key={t.key} className="@container/card">
            <CardHeader>
              <CardDescription>{t.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                {t.value}
              </CardTitle>
              <CardAction>
                <Badge variant="outline">
                  {TrendIcon ? <TrendIcon /> : null}
                  {t.badge}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className="flex-col items-start gap-1.5 text-sm">
              <div className="line-clamp-1 flex gap-2 font-medium">
                {t.bold}
                {TrendIcon ? <TrendIcon className="size-4" /> : null}
              </div>
              <div className="text-muted-foreground">{t.hint}</div>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
