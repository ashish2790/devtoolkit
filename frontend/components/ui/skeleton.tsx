import * as React from "react";
import { cn } from "@/lib/utils";

/** Decorative placeholder. Mark the surrounding region aria-busy="true" while loading. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };
