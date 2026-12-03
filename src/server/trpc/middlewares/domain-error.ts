import { TRPCError, type TRPC_ERROR_CODE_KEY } from "@trpc/server";
import {
  DomainError,
  type DomainErrorKind,
} from "@/server/errors/domain-error";
import { middleware } from "../init";

// `satisfies` makes this exhaustive: adding a DomainErrorKind without a code fails typecheck.
const CODE_BY_KIND = {
  not_found: "NOT_FOUND",
  invalid_input: "BAD_REQUEST",
} as const satisfies Record<DomainErrorKind, TRPC_ERROR_CODE_KEY>;

/**
 * The single place where domain errors become tRPC errors. Services throw
 * transport-neutral errors; procedures never map errors themselves.
 */
export const mapDomainErrors = middleware(async ({ next }) => {
  const result = await next();
  if (!result.ok && result.error.cause instanceof DomainError) {
    const cause = result.error.cause;
    throw new TRPCError({
      code: CODE_BY_KIND[cause.kind],
      message: cause.message,
      cause,
    });
  }
  return result;
});
