const LOCALE = "en-US";

const DATE_TIME_PARTS: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

const localFormatter = new Intl.DateTimeFormat(LOCALE, DATE_TIME_PARTS);

const utcFormatter = new Intl.DateTimeFormat(LOCALE, {
  ...DATE_TIME_PARTS,
  timeZone: "UTC",
  timeZoneName: "short",
});

export function formatDateTime(date: Date): string {
  return localFormatter.format(date);
}

export function formatUtcDateTime(date: Date): string {
  return utcFormatter.format(date);
}
