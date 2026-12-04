const LOCALE = "en";

const relativeFormatter = new Intl.RelativeTimeFormat(LOCALE, {
  numeric: "auto",
});

const UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

const JUST_NOW_SECONDS = 45;

export function formatRelativeTime(date: Date, now: Date): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  if (Math.abs(seconds) < JUST_NOW_SECONDS) return "just now";

  const [unit, size] = UNITS.find(
    ([, unitSeconds]) => Math.abs(seconds) >= unitSeconds,
  ) ?? ["minute", 60];
  return relativeFormatter.format(Math.round(seconds / size), unit);
}

const stableDateFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function formatStableDate(date: Date): string {
  return stableDateFormatter.format(date);
}

const localDateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDateTime(date: Date): string {
  return localDateTimeFormatter.format(date);
}
