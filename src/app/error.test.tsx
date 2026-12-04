import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";

afterEach(() => {
  vi.restoreAllMocks();
});

function renderErrorPage(reset = vi.fn()) {
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(
    <ErrorPage
      error={new Error("connection string with secrets")}
      reset={reset}
    />,
  );
  return reset;
}

describe("error page", () => {
  it("explains what happened without exposing the error message", () => {
    renderErrorPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeVisible();
    expect(screen.queryByText(/secrets/)).not.toBeInTheDocument();
  });

  it("retries the failed segment when the user asks", async () => {
    const reset = renderErrorPage();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(reset).toHaveBeenCalledOnce();
  });
});
