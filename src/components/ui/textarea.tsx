import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { fieldControlClasses } from "./input";

export type TextareaProps = ComponentProps<"textarea">;

export function Textarea({ rows = 4, className, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(
        fieldControlClasses,
        "field-sizing-content max-h-64 min-h-28 resize-y py-2",
        className,
      )}
      {...props}
    />
  );
}
