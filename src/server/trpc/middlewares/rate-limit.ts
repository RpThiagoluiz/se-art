import { TRPCError } from "@trpc/server";
import { middleware } from "../init";

export const rateLimit = middleware(({ ctx, next }) => {
  const result = ctx.mutationRateLimiter.consume(ctx.clientKey);
  if (!result.allowed) {
    const seconds = Math.ceil(result.retryAfterMs / 1000);
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Too many changes in a short time. Try again in ${seconds} s.`,
    });
  }
  return next();
});
