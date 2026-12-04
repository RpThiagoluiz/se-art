import { describe, expect, it } from "vitest";
import { formatRelativeTime, formatStableDate } from "./format-date";

const NOW = new Date("2026-12-04T12:00:00.000Z");
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);

describe("formatRelativeTime", () => {
  it.each([
    [0, "just now"],
    [44, "just now"],
    [50, "1 minute ago"],
    [5 * 60, "5 minutes ago"],
    [60 * 60, "1 hour ago"],
    [3 * 60 * 60, "3 hours ago"],
    [24 * 60 * 60, "yesterday"],
    [3 * 24 * 60 * 60, "3 days ago"],
    [14 * 24 * 60 * 60, "2 weeks ago"],
    [60 * 24 * 60 * 60, "2 months ago"],
    [400 * 24 * 60 * 60, "last year"],
  ])("formats %i seconds ago as %s", (seconds, expected) => {
    expect(formatRelativeTime(ago(seconds), NOW)).toBe(expected);
  });

  it("treats a small clock skew into the future as just now", () => {
    expect(formatRelativeTime(ago(-10), NOW)).toBe("just now");
  });
});

describe("formatStableDate", () => {
  it("does not depend on the machine's time zone", () => {
    expect(formatStableDate(new Date("2026-12-04T23:30:00.000Z"))).toBe(
      "Dec 4, 2026",
    );
  });
});
