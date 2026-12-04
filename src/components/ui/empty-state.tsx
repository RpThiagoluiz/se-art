import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps extends Omit<
  ComponentProps<"section">,
  "title"
> {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  headingLevel?: 1 | 2;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  headingLevel = 2,
  className,
  ...props
}: EmptyStateProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const headingClasses =
    headingLevel === 1
      ? "text-primary text-2xl font-semibold tracking-tight"
      : "text-foreground text-base font-medium";

  return (
    <section
      className={cn(
        "flex flex-col items-center gap-3 px-4 py-12 text-center",
        className,
      )}
      {...props}
    >
      <span className="flex size-12 items-center justify-center rounded-full border bg-surface-raised text-primary">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <Heading className={headingClasses}>{title}</Heading>
      {description && (
        <p className="max-w-sm text-sm text-muted">{description}</p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </section>
  );
}
