import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends ComponentProps<"div"> {
  as?: "div" | "article" | "section";
}

export function Card({ as: Element = "div", className, ...props }: CardProps) {
  return (
    <Element
      className={cn(
        "rounded-xl border bg-surface-raised p-4 shadow-sm sm:p-5",
        className,
      )}
      {...props}
    />
  );
}
