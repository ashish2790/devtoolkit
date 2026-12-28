import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

type FieldControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  required?: boolean;
};

type FieldProps = {
  label: React.ReactNode;
  description?: React.ReactNode;
  /** When set, the control is marked invalid and the message is announced (role="alert"). */
  error?: React.ReactNode;
  required?: boolean;
  id?: string;
  className?: string;
  /** Spread the provided props onto the control so label, description and error are wired up. */
  children: (control: FieldControlProps) => React.ReactNode;
};

function Field({ label, description, error, required, id: idProp, className, children }: FieldProps) {
  const autoId = React.useId();
  const id = idProp ?? autoId;
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div data-slot="field" className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        required,
      })}
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export { Field };
export type { FieldControlProps, FieldProps };
