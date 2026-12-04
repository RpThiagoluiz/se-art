import { describe, expect, it } from "vitest";
import { formatDateTime, formatUtcDateTime } from "./format-date";

describe("formatUtcDateTime", () => {
  it("shows the US date and time in UTC, whatever the machine's time zone", () => {
    expect(formatUtcDateTime(new Date("2026-12-04T23:30:00.000Z"))).toBe(
      "Dec 4, 2026, 11:30 PM UTC",
    );
  });
});

describe("formatDateTime", () => {
  it("shows the US date and time with hours and minutes, without the zone", () => {
    expect(formatDateTime(new Date("2026-12-04T15:05:00.000Z"))).toMatch(
      /^[A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2}\s[AP]M$/,
    );
  });
});
