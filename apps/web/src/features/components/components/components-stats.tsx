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
import type { ComponentsStats as ComponentsStatsModel } from "../lib/derive-components-stats";

interface Tile {
  key: keyof ComponentsStatsModel;
  label: string;
  badge: string;
  badgeTrend: "up" | "down" | "flat";
  bold: string;
  hint: string;
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function buildTiles(stats: ComponentsStatsModel): Tile[] {
  const tsxPct = pct(stats.tsx, stats.total);
  const htmlPct = pct(stats.html, stats.total);

  return [
    {
      key: "total",
      label: "Components",
      badge: stats.createdLast7d > 0 ? `+${stats.createdLast7d}` : "0",
      badgeTrend: stats.createdLast7d > 0 ? "up" : "flat",
      bold:
        stats.createdLast7d > 0
          ? `${stats.createdLast7d} new this week`
          : "No new components this week",
      hint: "Saved live components in this workspace",
    },
    {
      key: "tsx",
      label: "TSX",
      badge: `${tsxPct}%`,
      badgeTrend: tsxPct >= 50 ? "up" : "flat",
      bold: tsxPct >= 50 ? "TSX-first" : "HTML-first",
      hint: "React live components",
    },
    {
      key: "html",
      label: "HTML",
      badge: `${htmlPct}%`,
      badgeTrend: htmlPct >= 50 ? "up" : "flat",
      bold: htmlPct >= 50 ? "HTML-first" : "Fewer HTML embeds",
      hint: "Sandboxed HTML embeds",
    },
    {
      key: "createdLast7d",
      label: "New 7d",
      badge: stats.createdLast7d > 0 ? "+" : "0",
      badgeTrend: stats.createdLast7d > 0 ? "up" : "flat",
      bold: `${stats.createdLast7d} created`,
      hint: "First save this week",
    },
  ];
}

export function ComponentsStats({ stats }: { stats: ComponentsStatsModel }) {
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
