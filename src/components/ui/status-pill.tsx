import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const toneClasses = {
  pending: "bg-status-pending-soft text-status-pending",
  "in-progress": "bg-status-in-progress-soft text-status-in-progress",
  completed: "bg-status-completed-soft text-status-completed",
} as const;

export type StatusPillTone = keyof typeof toneClasses;

export interface StatusPillProps extends ComponentProps<"span"> {
  tone: StatusPillTone;
}

export function StatusPill({
  tone,
  className,
  children,
  ...props
}: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
