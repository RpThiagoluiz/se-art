import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/routers/_app";
import { createTRPCContext } from "@/server/trpc/context";

// tRPC over HTTP: docs/adr/0010-trpc-api-layer.md
function handler(req: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ headers: req.headers }),
    onError({ error, path }) {
      // Expected failures (validation, not found, rate limit) are part of the contract.
      // Only unexpected ones are logged, without the request input.
      if (error.code === "INTERNAL_SERVER_ERROR") {
        console.error(
          `tRPC ${path ?? "<unknown>"} failed:`,
          error.cause ?? error,
        );
      }
    },
  });
}

// Queries arrive as GET and mutations as POST. Both must be exported.
export { handler as GET, handler as POST };
