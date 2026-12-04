import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type SpinnerProps = Omit<
  ComponentProps<typeof LoaderCircle>,
  "children"
>;

export function Spinner({ className, ...props }: SpinnerProps) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn("size-4 shrink-0 motion-safe:animate-spin", className)}
      {...props}
    />
  );
}
