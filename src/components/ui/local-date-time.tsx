"use client";

import type { ComponentProps } from "react";
import { formatDateTime, formatUtcDateTime } from "@/lib/format-date";
import { useHydrated } from "@/lib/use-hydrated";

export interface LocalDateTimeProps extends Omit<
  ComponentProps<"time">,
  "dateTime" | "children"
> {
  date: Date;
}

export function LocalDateTime({ date, ...props }: LocalDateTimeProps) {
  const hydrated = useHydrated();

  return (
    <time dateTime={date.toISOString()} {...props}>
      {hydrated ? formatDateTime(date) : formatUtcDateTime(date)}
    </time>
  );
}
