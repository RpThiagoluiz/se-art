import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const widthClasses = {
  list: "max-w-3xl",
  form: "max-w-xl",
} as const;

export interface PageContainerProps extends ComponentProps<"div"> {
  width?: keyof typeof widthClasses;
}

export function PageContainer({
  width = "list",
  className,
  ...props
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
        widthClasses[width],
        className,
      )}
      {...props}
    />
  );
}
