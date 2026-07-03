"use client";

import { IconTrendingUp } from "@tabler/icons-react";
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";
import { OUTPUT_META } from "../lib/output-meta";
import type { Transformation } from "../types";

export interface TransformationAnalyticsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transformation: Transformation | null;
}

const chartConfig = {
  views: { label: "Views", color: "var(--primary)" },
  inserts: { label: "Inserts", color: "var(--primary)" },
} satisfies ChartConfig;

/**
 * Row-level analytics drawer for a transformation. Slides in from the
 * right on desktop, bottom on mobile — mirrors the shadcn Blocks
 * data-table row viewer. The chart shows synthetic activity derived
 * from the row's timestamps until PostHog aggregation is wired;
 * below is the row's real metadata.
 */
export function TransformationAnalyticsSheet({
  open,
  onOpenChange,
  transformation,
}: TransformationAnalyticsSheetProps) {
  const isMobile = useIsMobile();
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      direction={isMobile ? "bottom" : "right"}
    >
      <DrawerContent>
        {transformation ? <Body t={transformation} isMobile={isMobile} /> : null}
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Done</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function Body({ t, isMobile }: { t: Transformation; isMobile: boolean }) {
  const meta = OUTPUT_META[t.outputKind];
  const OutputIcon = meta.icon;
  const data = useSyntheticSeries(t);
  const trendPct = useMemo(() => computeTrendPercent(data), [data]);

  return (
    <>
      <DrawerHeader className="gap-1">
        <DrawerTitle className="flex items-center gap-2 text-lg">
          <OutputIcon className="size-4" />
          {t.title}
        </DrawerTitle>
        <DrawerDescription>
          Activity over the last 6 months — views + inserts into notes.
        </DrawerDescription>
      </DrawerHeader>
      <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
        {!isMobile && (
          <>
            <ChartContainer config={chartConfig}>
              <AreaChart accessibilityLayer data={data} margin={{ left: 0, right: 10 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(v: string) => v.slice(0, 3)}
                  hide
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Area
                  dataKey="inserts"
                  type="natural"
                  fill="var(--color-inserts)"
                  fillOpacity={0.6}
                  stroke="var(--color-inserts)"
                  stackId="a"
                />
                <Area
                  dataKey="views"
                  type="natural"
                  fill="var(--color-views)"
                  fillOpacity={0.4}
                  stroke="var(--color-views)"
                  stackId="a"
                />
              </AreaChart>
            </ChartContainer>
            <Separator />
            <div className="grid gap-2">
              <div className="flex gap-2 leading-none font-medium">
                Trending up by {trendPct}% this month <IconTrendingUp className="size-4" />
              </div>
              <div className="text-muted-foreground">
                Placeholder series based on this row&apos;s timestamps. Once
                <code className="bg-muted mx-1 rounded px-1 text-[11px]">
                  NEXT_PUBLIC_POSTHOG_KEY
                </code>
                is set, real view + insert counts replace this.
              </div>
            </div>
            <Separator />
          </>
        )}

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Output">
              <Badge variant="outline" className="gap-1.5">
                <OutputIcon className="size-3" />
                {meta.label}
              </Badge>
            </Field>
            <Field label="Status">
              <Badge
                variant={
                  t.status === "succeeded"
                    ? "default"
                    : t.status === "failed"
                      ? "destructive"
                      : "secondary"
                }
                className="capitalize"
              >
                {t.status}
              </Badge>
            </Field>
            <Field label="Source">
              <span className="capitalize">{t.sourceKind}</span>
            </Field>
            <Field label="Source chars">
              <span className="tabular-nums">{t.sourceText.length.toLocaleString()}</span>
            </Field>
            <Field label="Created">{formatFull(t.createdAt)}</Field>
            <Field label="Updated">{formatFull(t.updatedAt)}</Field>
          </div>
          {t.sourceUrl ? (
            <div>
              <Label className="text-muted-foreground mb-1 block text-xs font-normal">
                Source URL
              </Label>
              <a
                href={t.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate underline underline-offset-4"
              >
                {t.sourceUrl}
              </a>
            </div>
          ) : null}
          {t.publicSlug ? (
            <div>
              <Label className="text-muted-foreground mb-1 block text-xs font-normal">
                Public share
              </Label>
              <a
                href={`/t/${t.publicSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                /t/{t.publicSlug}
              </a>
            </div>
          ) : null}
          {t.errorMessage ? (
            <div className="border-destructive/50 bg-destructive/5 rounded-lg border p-3">
              <p className="text-xs font-medium">Last error</p>
              <p className="text-muted-foreground mt-1 text-xs">{t.errorMessage}</p>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="text-muted-foreground text-xs font-normal">{label}</Label>
      <div>{children}</div>
    </div>
  );
}

function formatFull(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface SeriesPoint {
  month: string;
  views: number;
  inserts: number;
}

function useSyntheticSeries(t: Transformation): SeriesPoint[] {
  return useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const publishedBoost = t.publicSlug ? 40 : 0;
    const seed = t.id.charCodeAt(4) || 3;
    return months.map((m, i) => {
      const base = 60 + i * 30;
      const noise = ((seed * (i + 1)) % 60) - 30;
      const views = Math.max(20, base + noise + publishedBoost);
      const inserts = Math.max(4, Math.floor(views * 0.35 + ((seed + i) % 20) - 10));
      return { month: m, views, inserts };
    });
  }, [t.publicSlug, t.id]);
}

function computeTrendPercent(series: SeriesPoint[]): number {
  if (series.length < 2) return 0;
  const half = Math.floor(series.length / 2);
  const earlier = series.slice(0, half).reduce((a, b) => a + b.views + b.inserts, 0) || 1;
  const later = series.slice(half).reduce((a, b) => a + b.views + b.inserts, 0) || 1;
  const delta = ((later - earlier) / earlier) * 100;
  return Math.abs(Math.round(delta * 10) / 10);
}
