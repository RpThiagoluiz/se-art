"use client";

import { useSyncExternalStore, type ComponentProps } from "react";
import { formatDateTime, formatUtcDateTime } from "@/lib/format-date";

export interface LocalDateTimeProps extends Omit<
  ComponentProps<"time">,
  "dateTime" | "children"
> {
  date: Date;
}

const subscribe = () => () => {};

export function LocalDateTime({ date, ...props }: LocalDateTimeProps) {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <time dateTime={date.toISOString()} {...props}>
      {inBrowser ? formatDateTime(date) : formatUtcDateTime(date)}
    </time>
  );
}
