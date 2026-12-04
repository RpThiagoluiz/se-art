import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDateTime, formatUtcDateTime } from "@/lib/format-date";
import { LocalDateTime } from "./local-date-time";

const DATE = new Date("2026-12-04T23:30:00.000Z");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LocalDateTime", () => {
  it("renders the UTC date and time on the server, so the HTML does not depend on its time zone", () => {
    const html = renderToString(<LocalDateTime date={DATE} />);

    expect(html).toContain(`dateTime="${DATE.toISOString()}"`);
    expect(html).toContain(formatUtcDateTime(DATE));
  });

  it("switches to the browser's local time after hydration, without a mismatch", async () => {
    const consoleError = vi.spyOn(console, "error");
    const serverHtml = renderToString(<LocalDateTime date={DATE} />);
    const container = new DOMParser().parseFromString(
      `<div>${serverHtml}</div>`,
      "text/html",
    ).body.firstElementChild as HTMLElement;
    document.body.append(container);

    await act(async () => {
      hydrateRoot(container, <LocalDateTime date={DATE} />);
    });

    expect(container.querySelector("time")).toHaveTextContent(
      formatDateTime(DATE),
    );
    expect(consoleError).not.toHaveBeenCalled();
    container.remove();
  });

  it("shows the local time right away when rendered in the browser", () => {
    render(<LocalDateTime date={DATE} />);

    expect(screen.getByText(formatDateTime(DATE))).toHaveAttribute(
      "dateTime",
      DATE.toISOString(),
    );
  });
});
