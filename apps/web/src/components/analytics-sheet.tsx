/**
 * Reusable analytics drawer. One implementation, several call sites
 * (notes, transformer, and any future workspace resource). Right side
 * on desktop, bottom on mobile — mirrors the shadcn Blocks data-table
 * row viewer.
 *
 * Callers describe their data:
 *   - `title` + `description`                — header
 *   - `range` + `onRangeChange` + options    — small select in header
 *   - `series` + optional trend + note copy  — area chart body
 *   - `stats: StatTile[]`                    — 3-col grid of numbers
 *   - `children`                             — freeform metadata below
 *
 * The chart config is fixed (`views` + `interactions` stacked areas)
 * because that's what every reader-side analytics view will show. If a
 * future consumer needs different series, we can lift `chartConfig` and
 * `<Area>` children to a prop later — YAGNI for now.
 */
"use client";

import { IconTrendingUp } from "@tabler/icons-react";
import * as React from "react";
import type { ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";

const chartConfig = {
  views: { label: "Views", color: "var(--primary)" },
  interactions: { label: "Interactions", color: "var(--primary)" },
} satisfies ChartConfig;

export interface AnalyticsRangeOption<TRange extends string = string> {
  value: TRange;
  label: string;
}

export interface AnalyticsSeriesPoint {
  /** X-axis label. Kept as a string so the caller controls bucket format. */
  bucket: string;
  views: number;
  interactions: number;
}

export interface AnalyticsStat {
  label: string;
  value: number | string;
  hint?: string;
}

export interface AnalyticsSheetProps<TRange extends string = string> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Selected time range + options for the header select. */
  range: TRange;
  onRangeChange: (r: TRange) => void;
  rangeOptions: AnalyticsRangeOption<TRange>[];
  series: AnalyticsSeriesPoint[];
  /** Trend copy shown below the chart. If omitted, the block is skipped. */
  trend?: {
    /** Signed percent (positive/negative arrow flips automatically). */
    percent: number;
    hint?: ReactNode;
  };
  stats: AnalyticsStat[];
  /** Freeform metadata / links rendered under the stat grid. */
  children?: ReactNode;
  /** Extra actions in the drawer footer, left of the default "Done" button. */
  footerExtras?: ReactNode;
}

export function AnalyticsSheet<TRange extends string = string>({
  open,
  onOpenChange,
  title,
  description,
  range,
  onRangeChange,
  rangeOptions,
  series,
  trend,
  stats,
  children,
  footerExtras,
}: AnalyticsSheetProps<TRange>) {
  const isMobile = useIsMobile();
  const activeRangeLabel =
    rangeOptions.find((r) => r.value === range)?.label ?? "";

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      direction={isMobile ? "bottom" : "right"}
    >
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle className="text-lg">{title}</DrawerTitle>
          {description ? <DrawerDescription>{description}</DrawerDescription> : null}
          <div className="mt-2 flex items-center gap-2">
            <Label htmlFor="analytics-range" className="text-muted-foreground text-xs font-normal">
              Range
            </Label>
            <Select
              value={range}
              onValueChange={(v) => onRangeChange(v as TRange)}
            >
              <SelectTrigger id="analytics-range" className="h-8 w-40 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {rangeOptions.map((r) => (
                  <SelectItem key={r.value} value={r.value} className="text-xs">
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          {!isMobile && (
            <>
              <ChartContainer config={chartConfig}>
                <AreaChart accessibilityLayer data={series} margin={{ left: 0, right: 10 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="bucket"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    hide
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <Area
                    dataKey="interactions"
                    type="natural"
                    fill="var(--color-interactions)"
                    fillOpacity={0.55}
                    stroke="var(--color-interactions)"
                    stackId="a"
                  />
                  <Area
                    dataKey="views"
                    type="natural"
                    fill="var(--color-views)"
                    fillOpacity={0.35}
                    stroke="var(--color-views)"
                    stackId="a"
                  />
                </AreaChart>
              </ChartContainer>
              {trend ? (
                <>
                  <Separator />
                  <div className="grid gap-2">
                    <div className="flex gap-2 leading-none font-medium">
                      {trend.percent >= 0 ? "Trending up by" : "Down by"}{" "}
                      {Math.abs(trend.percent)}% this period{" "}
                      <IconTrendingUp className="size-4" />
                    </div>
                    {trend.hint ? (
                      <div className="text-muted-foreground text-xs">
                        {activeRangeLabel}. {trend.hint}
                      </div>
                    ) : (
                      <div className="text-muted-foreground text-xs">{activeRangeLabel}</div>
                    )}
                  </div>
                </>
              ) : null}
              <Separator />
            </>
          )}

          {stats.length > 0 ? (
            <div className="grid grid-cols-3 gap-3">
              {stats.map((s) => (
                <StatTile key={s.label} label={s.label} value={s.value} hint={s.hint} />
              ))}
            </div>
          ) : null}

          {children ? (
            <>
              <Separator />
              {children}
            </>
          ) : null}
        </div>
        <DrawerFooter>
          {footerExtras}
          <DrawerClose asChild>
            <Button variant="outline">Done</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint?: string;
}) {
  return (
    <div className="border-border/60 rounded-lg border p-3">
      <div className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
        {label}
      </div>
      <div className="text-foreground mt-1 text-xl font-semibold tabular-nums">
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
      {hint ? (
        <div className="text-muted-foreground/70 mt-0.5 text-[10px]">{hint}</div>
      ) : null}
    </div>
  );
}

/**
 * Two-column metadata block, spaced like the Field component in the
 * old per-resource sheets. Exported so callers get consistent spacing.
 */
export function AnalyticsField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="text-muted-foreground text-xs font-normal">{label}</Label>
      <div>{children}</div>
    </div>
  );
}

// =============================================================================
// Shared time-range utilities — every resource-flavoured sheet reuses these
// so the range dropdown behaves consistently and bucket counts stay uniform.
// =============================================================================

export type AnalyticsRange = "1d" | "7d" | "30d" | "6mo" | "1y";

export const RANGE_OPTIONS: AnalyticsRangeOption<AnalyticsRange>[] = [
  { value: "1d", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "6mo", label: "Last 6 months" },
  { value: "1y", label: "Last year" },
];

export function bucketsForRange(range: AnalyticsRange): string[] {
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

/**
 * Deterministic placeholder time-series keyed off a resource id + range.
 * Every consumer that doesn't yet have real PostHog aggregation calls this
 * so charts always render something plausible. Replace with a real query
 * once telemetry is in.
 */
export function buildSyntheticSeries(input: {
  id: string;
  range: AnalyticsRange;
  publicBoost?: boolean;
}): AnalyticsSeriesPoint[] {
  const seed = input.id.charCodeAt(4) || 3;
  const buckets = bucketsForRange(input.range);
  const boost = input.publicBoost ? 30 : 0;
  return buckets.map((label, i) => {
    const base = 40 + i * (input.range === "1d" ? 2 : 10);
    const noise = ((seed * (i + 1)) % 40) - 20;
    const views = Math.max(5, base + noise + boost);
    const interactions = Math.max(1, Math.floor(views * 0.4 + ((seed + i) % 12) - 6));
    return { bucket: label, views, interactions };
  });
}

export function computeSeriesTrendPct(series: AnalyticsSeriesPoint[]): number {
  if (series.length < 2) return 0;
  const half = Math.floor(series.length / 2);
  const earlier =
    series.slice(0, half).reduce((a, b) => a + b.views + b.interactions, 0) || 1;
  const later =
    series.slice(half).reduce((a, b) => a + b.views + b.interactions, 0) || 1;
  const delta = ((later - earlier) / earlier) * 100;
  return Math.round(delta * 10) / 10;
}

export function formatFullDate(iso: Date | string): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// =============================================================================
// Generic resource analytics sheet — minimal drop-in when a resource
// doesn't have its own stat set yet. Just shows metadata + placeholder
// chart. Callers can pass extra stat tiles.
// =============================================================================

export interface GenericResource {
  id: string;
  title: string;
  visibility?: string | null;
  publicSlug?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface GenericAnalyticsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource: GenericResource | null;
  /** Header lead-in — e.g. "canvas", "composition", "component". */
  kindLabel: string;
  /** URL pattern for the public-share link. Receives the slug. */
  publicPrefix?: string;
  /** Optional extra tiles rendered above the metadata block. */
  extraStats?: AnalyticsStat[];
}

export function GenericAnalyticsSheet({
  open,
  onOpenChange,
  resource,
  kindLabel,
  publicPrefix = "/p",
  extraStats = [],
}: GenericAnalyticsSheetProps) {
  const [range, setRange] = React.useState<AnalyticsRange>("30d");
  const series = React.useMemo(
    () =>
      resource
        ? buildSyntheticSeries({
            id: resource.id,
            range,
            publicBoost: !!resource.publicSlug,
          })
        : [],
    [resource, range],
  );
  const trendPct = React.useMemo(() => computeSeriesTrendPct(series), [series]);

  if (!resource) return null;

  return (
    <AnalyticsSheet
      open={open}
      onOpenChange={onOpenChange}
      title={resource.title || `Untitled ${kindLabel}`}
      description={`Reader activity + engagement for this ${kindLabel}.`}
      range={range}
      onRangeChange={setRange}
      rangeOptions={RANGE_OPTIONS}
      series={series}
      trend={{
        percent: trendPct,
        hint: (
          <>
            Placeholder series based on this row&apos;s timestamps. Real view
            + interaction counts land once telemetry aggregation is on.
          </>
        ),
      }}
      stats={extraStats}
    >
      <div className="grid grid-cols-2 gap-4">
        {resource.visibility ? (
          <AnalyticsField label="Visibility">
            <span className="text-sm capitalize">{resource.visibility}</span>
          </AnalyticsField>
        ) : null}
        <AnalyticsField label="Created">{formatFullDate(resource.createdAt)}</AnalyticsField>
        <AnalyticsField label="Updated">{formatFullDate(resource.updatedAt)}</AnalyticsField>
      </div>
      {resource.publicSlug ? (
        <div className="mt-4">
          <Label className="text-muted-foreground mb-1 block text-xs font-normal">
            Public share
          </Label>
          <a
            href={`${publicPrefix}/${resource.publicSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            {publicPrefix}/{resource.publicSlug}
          </a>
        </div>
      ) : null}
    </AnalyticsSheet>
  );
}
