"use client";

import {
  Blocks,
  ChevronDown,
  Columns2,
  FileText,
  LayoutGrid,
  Sparkles,
  Video,
  Wand2,
} from "lucide-react";
import type { PaneType } from "@/features/projects";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const PANE_META: Record<
  PaneType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  notes: { label: "Notes", icon: FileText },
  canvas: { label: "Canvas", icon: LayoutGrid },
  composer: { label: "Composer", icon: Sparkles },
  transformer: { label: "Transformer", icon: Wand2 },
  meetings: { label: "Meetings", icon: Video },
  components: { label: "Components", icon: Blocks },
};

const PANE_ORDER: PaneType[] = [
  "notes",
  "canvas",
  "composer",
  "transformer",
  "meetings",
  "components",
];

/**
 * [A ▼] [Both] [B ▼] — the layout toggle for the project split view.
 *
 * Each end is a split button (label + chevron). Clicking the label
 * selects that pane in solo mode; the chevron opens a menu to swap
 * what that pane IS. The middle button selects the 50/50 split.
 * Selection state is signalled via aria-pressed + a filled variant.
 */
export interface PanePickerProps {
  paneA: PaneType;
  paneB: PaneType;
  layout: "A" | "both" | "B";
  onChange: (next: { paneA: PaneType; paneB: PaneType; layout: "A" | "both" | "B" }) => void;
}

export function PanePicker({ paneA, paneB, layout, onChange }: PanePickerProps) {
  const A = PANE_META[paneA];
  const B = PANE_META[paneB];
  const AIcon = A.icon;
  const BIcon = B.icon;

  function pickA(next: PaneType) {
    onChange({ paneA: next, paneB, layout });
  }
  function pickB(next: PaneType) {
    onChange({ paneA, paneB: next, layout });
  }

  const selectedClass = "bg-accent text-accent-foreground";

  return (
    <ButtonGroup>
      <Button
        variant="outline"
        size="sm"
        aria-pressed={layout === "A"}
        onClick={() => onChange({ paneA, paneB, layout: "A" })}
        className={cn(layout === "A" && selectedClass)}
      >
        <AIcon className="size-3.5" />
        {A.label}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            aria-label={`Change left pane (currently ${A.label})`}
            className={cn("px-1.5!", layout === "A" && selectedClass)}
          >
            <ChevronDown className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
          {PANE_ORDER.map((t) => {
            const meta = PANE_META[t];
            const Icon = meta.icon;
            return (
              <DropdownMenuItem
                key={t}
                onSelect={() => pickA(t)}
                disabled={t === paneB}
                className={t === paneA ? "bg-accent font-medium" : ""}
              >
                <Icon className="size-3.5" />
                {meta.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        variant="outline"
        size="sm"
        aria-pressed={layout === "both"}
        onClick={() => onChange({ paneA, paneB, layout: "both" })}
        className={cn(layout === "both" && selectedClass)}
      >
        <Columns2 className="size-3.5" />
        Both
      </Button>
      <Button
        variant="outline"
        size="sm"
        aria-pressed={layout === "B"}
        onClick={() => onChange({ paneA, paneB, layout: "B" })}
        className={cn(layout === "B" && selectedClass)}
      >
        <BIcon className="size-3.5" />
        {B.label}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            aria-label={`Change right pane (currently ${B.label})`}
            className={cn("px-1.5!", layout === "B" && selectedClass)}
          >
            <ChevronDown className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          {PANE_ORDER.map((t) => {
            const meta = PANE_META[t];
            const Icon = meta.icon;
            return (
              <DropdownMenuItem
                key={t}
                onSelect={() => pickB(t)}
                disabled={t === paneA}
                className={t === paneB ? "bg-accent font-medium" : ""}
              >
                <Icon className="size-3.5" />
                {meta.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}
