import * as React from "react";
import { cn } from "@/lib/utils";
import { fieldControlClasses } from "./input";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldControlClasses, "min-h-24 resize-y", className)}
      {...props}
    />
  );
}

export { Textarea };
