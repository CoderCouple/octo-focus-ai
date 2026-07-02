import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Groups adjacent buttons into a single visual unit. Collapses shared
 * borders and rounds only the endcaps, so `[Button][Button][Button]`
 * reads as one segmented control instead of three separate tiles.
 *
 * Use with `variant="outline"` buttons for a bordered look, or
 * `variant="ghost"` for a filled look.
 */
export function ButtonGroup({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div
      data-slot="button-group"
      role="group"
      className={cn(
        "inline-flex items-center [&>*]:rounded-none [&>*:first-child]:rounded-l-md [&>*:last-child]:rounded-r-md [&>*+*]:-ml-px [&>*]:focus-visible:z-10",
        className,
      )}
      {...props}
    />
  );
}
