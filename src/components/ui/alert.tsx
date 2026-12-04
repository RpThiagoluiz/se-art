import { CircleAlert } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Alert({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger-strong",
        className,
      )}
      {...props}
    >
      <span className="flex h-5 shrink-0 items-center">
        <CircleAlert aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
