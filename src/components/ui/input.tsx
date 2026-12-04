import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const fieldControlClasses = cn(
  "w-full rounded-lg border border-input bg-surface-raised px-3 text-base text-foreground placeholder:text-muted",
  "hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
  "disabled:opacity-60 aria-invalid:border-danger",
);

export type InputProps = ComponentProps<"input">;

export function Input({ type = "text", className, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(fieldControlClasses, "h-11", className)}
      {...props}
    />
  );
}
