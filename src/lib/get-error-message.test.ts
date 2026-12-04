import { TRPCClientError } from "@trpc/client";
import { describe, expect, it } from "vitest";
import {
  getErrorCode,
  getErrorMessage,
  hasErrorCode,
  NETWORK_ERROR_MESSAGE,
  UNKNOWN_ERROR_MESSAGE,
} from "./get-error-message";

function serverError(code: string, message: string) {
  return TRPCClientError.from({
    error: { code: -32600, message, data: { code, httpStatus: 400 } },
  });
}

describe("getErrorMessage", () => {
  it("shows the server's message for expected failures", () => {
    expect(getErrorMessage(serverError("NOT_FOUND", "Task not found"))).toBe(
      "Task not found",
    );
    expect(
      getErrorMessage(serverError("TOO_MANY_REQUESTS", "Too many changes")),
    ).toBe("Too many changes");
  });

  it("never shows the message of an unexpected server failure", () => {
    expect(
      getErrorMessage(
        serverError("INTERNAL_SERVER_ERROR", "stack and secrets"),
      ),
    ).toBe(UNKNOWN_ERROR_MESSAGE);
  });

  it("explains a failure to reach the server", () => {
    const error = TRPCClientError.from(new TypeError("Failed to fetch"));

    expect(getErrorMessage(error)).toBe(NETWORK_ERROR_MESSAGE);
  });

  it("falls back for anything that is not a tRPC error", () => {
    expect(getErrorMessage(new Error("boom"))).toBe(UNKNOWN_ERROR_MESSAGE);
    expect(
      getErrorMessage("boom", "Couldn't delete the task. Try again."),
    ).toBe("Couldn't delete the task. Try again.");
  });
});

describe("getErrorCode / hasErrorCode", () => {
  it("reads the tRPC code from server errors only", () => {
    expect(getErrorCode(serverError("NOT_FOUND", "Task not found"))).toBe(
      "NOT_FOUND",
    );
    expect(
      hasErrorCode(serverError("NOT_FOUND", "Task not found"), "NOT_FOUND"),
    ).toBe(true);
    expect(
      getErrorCode(TRPCClientError.from(new TypeError("Failed to fetch"))),
    ).toBeUndefined();
    expect(getErrorCode(new Error("boom"))).toBeUndefined();
  });
});
