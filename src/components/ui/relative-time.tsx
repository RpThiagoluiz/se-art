"use client";

import { useEffect, useState, type ComponentProps } from "react";
import {
  formatDateTime,
  formatRelativeTime,
  formatStableDate,
} from "@/lib/format-date";

const REFRESH_INTERVAL_MS = 60_000;

export interface RelativeTimeProps extends Omit<
  ComponentProps<"time">,
  "dateTime" | "children"
> {
  date: Date;
}

export function RelativeTime({ date, ...props }: RelativeTimeProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(
      () => setNow(new Date()),
      REFRESH_INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, []);

  return (
    <time
      dateTime={date.toISOString()}
      title={now ? formatDateTime(date) : undefined}
      {...props}
    >
      {now ? formatRelativeTime(date, now) : formatStableDate(date)}
    </time>
  );
}
