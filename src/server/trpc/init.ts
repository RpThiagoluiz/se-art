import "server-only";
import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import { z, ZodError } from "zod";
import type { TRPCContext } from "./context";

const isProduction = process.env.NODE_ENV === "production";

// tRPC as the API layer: docs/adr/0010-trpc-api-layer.md
const t = initTRPC.context<TRPCContext>().create({
  // Keeps Date as Date; the client link uses it too: docs/adr/0011-superjson.md
  transformer: superjson,
  // Stack traces are only included outside production.
  isDev: !isProduction,
  errorFormatter({ shape, error }) {
    const zodError = error.cause instanceof ZodError ? error.cause : null;

    // Validation: the first rule message is readable ("Title is required"), and
    // fieldErrors lets the form place each message next to its field.
    if (zodError) {
      return {
        ...shape,
        message: zodError.issues[0]?.message ?? "Invalid input",
        data: { ...shape.data, zodError: z.flattenError(zodError) },
      };
    }

    // Unexpected failures must not leak internal messages to clients in production.
    const message =
      isProduction && error.code === "INTERNAL_SERVER_ERROR"
        ? "Internal server error"
        : shape.message;

    return { ...shape, message, data: { ...shape.data, zodError: null } };
  },
});

// Building blocks. Procedures with middlewares applied live in `procedures.ts`.
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const middleware = t.middleware;
export const baseProcedure = t.procedure;
