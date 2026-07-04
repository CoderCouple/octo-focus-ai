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
import type { TransformerStats as TransformerStatsModel } from "../lib/derive-transformer-stats";

interface Tile {
  key: keyof TransformerStatsModel;
  label: string;
  badge: string;
  badgeTrend: "up" | "down" | "flat";
  bold: string;
  hint: string;
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function buildTiles(stats: TransformerStatsModel): Tile[] {
  const successPct = pct(stats.succeeded, stats.total);
  const failedPct = pct(stats.failed, stats.total);
  return [
    {
      key: "total",
      label: "Transformations",
      badge: stats.createdLast7d > 0 ? `+${stats.createdLast7d}` : "0",
      badgeTrend: stats.createdLast7d > 0 ? "up" : "flat",
      bold:
        stats.createdLast7d > 0
          ? `${stats.createdLast7d} created this week`
          : "No new transformations this week",
      hint: "All time across the workspace",
    },
    {
      key: "succeeded",
      label: "Succeeded",
      badge: `${successPct}%`,
      badgeTrend: successPct >= 80 ? "up" : "down",
      bold: successPct >= 80 ? "Mostly clean runs" : "Some runs need attention",
      hint: "Finished without error",
    },
    {
      key: "running",
      label: "Running",
      badge: stats.running > 0 ? `${stats.running}` : "0",
      badgeTrend: "flat",
      bold: stats.running > 0 ? "Currently generating" : "All idle",
      hint: "Pending + running now",
    },
    {
      key: "failed",
      label: "Failed",
      badge: `${failedPct}%`,
      badgeTrend: stats.failed > 0 ? "down" : "up",
      bold: stats.failed > 0 ? `${stats.failed} to inspect` : "No failures",
      hint: "Failed runs still on record",
    },
  ];
}

export function TransformerStats({ stats }: { stats: TransformerStatsModel }) {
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
                {stats[t.key].toLocaleString()}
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
