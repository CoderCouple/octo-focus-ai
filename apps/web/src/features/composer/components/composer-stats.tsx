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
import type { ComposerStats as ComposerStatsModel } from "../lib/derive-composer-stats";

interface Tile {
  key: keyof ComposerStatsModel;
  label: string;
  badge: string;
  badgeTrend: "up" | "down" | "flat";
  bold: string;
  hint: string;
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function buildTiles(stats: ComposerStatsModel): Tile[] {
  const activePct = pct(stats.active7d, stats.total);
  const avgMsgs = stats.total > 0 ? Math.round(stats.messagesTotal / stats.total) : 0;

  return [
    {
      key: "total",
      label: "Composer threads",
      badge: stats.createdLast7d > 0 ? `+${stats.createdLast7d}` : "0",
      badgeTrend: stats.createdLast7d > 0 ? "up" : "flat",
      bold:
        stats.createdLast7d > 0
          ? `${stats.createdLast7d} started this week`
          : "No new threads this week",
      hint: "One thread per project",
    },
    {
      key: "active7d",
      label: "Active 7d",
      badge: `${activePct}%`,
      badgeTrend: activePct >= 30 ? "up" : "down",
      bold: activePct >= 30 ? "Active week" : "Quiet week",
      hint: "Touched in the last 7 days",
    },
    {
      key: "messagesTotal",
      label: "Messages",
      badge: `${avgMsgs}/thread`,
      badgeTrend: "flat",
      bold: `${stats.messagesTotal.toLocaleString()} total`,
      hint: "Across every thread",
    },
    {
      key: "createdLast7d",
      label: "New 7d",
      badge: stats.createdLast7d > 0 ? "+" : "0",
      badgeTrend: stats.createdLast7d > 0 ? "up" : "flat",
      bold: `${stats.createdLast7d} started`,
      hint: "First message this week",
    },
  ];
}

export function ComposerStats({ stats }: { stats: ComposerStatsModel }) {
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
