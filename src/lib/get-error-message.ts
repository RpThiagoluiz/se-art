import { TRPCClientError } from "@trpc/client";
import type { TRPC_ERROR_CODE_KEY } from "@trpc/server";

export const NETWORK_ERROR_MESSAGE =
  "Can't reach the server. Check your connection and try again.";
export const UNKNOWN_ERROR_MESSAGE = "Something went wrong. Try again.";

export function getErrorCode(error: unknown): TRPC_ERROR_CODE_KEY | undefined {
  if (!(error instanceof TRPCClientError)) return undefined;
  const code: unknown = error.data?.code;
  return typeof code === "string" ? (code as TRPC_ERROR_CODE_KEY) : undefined;
}

export function hasErrorCode(
  error: unknown,
  code: TRPC_ERROR_CODE_KEY,
): boolean {
  return getErrorCode(error) === code;
}

export function getErrorMessage(
  error: unknown,
  fallback: string = UNKNOWN_ERROR_MESSAGE,
): string {
  if (!(error instanceof TRPCClientError)) return fallback;

  const code = getErrorCode(error);
  if (!code) return NETWORK_ERROR_MESSAGE;
  if (code === "INTERNAL_SERVER_ERROR" || !error.message) return fallback;
  return error.message;
}
