# ADR-0010: tRPC as the API layer

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The statement requires tRPC for the task CRUD. The decisions here are how to structure it: where validation, error mapping and cross-cutting rules live, and how the frontend consumes it.

## Options considered

Frontend consumption:

| Option                                                                      | Pros                                                                                                              | Cons                                                                                         |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Official `@trpc/tanstack-react-query` integration, wrapped by feature hooks | the documented setup evaluators recognize; generated query keys; SSR helpers (`HydrateClient`, in-process caller) | components must be kept away from tRPC by convention and lint rules                          |
| Own `api/` + `services/` layer over the vanilla client                      | classic REST-style layering                                                                                       | re-implements query keys and SSR helpers; a pass-through layer that hides what tRPC provides |

Error handling:

| Option                                                 | Pros                                                        | Cons                                        |
| ------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------- |
| Build `TRPCError` inside services                      | direct                                                      | services depend on the transport            |
| Map per procedure (`try/catch`)                        | explicit                                                    | repeated in every procedure; easy to forget |
| One middleware mapping transport-neutral domain errors | services stay pure; one place to change; exhaustive by type | one indirection to learn                    |

## Decision

Server (`@trpc/server` v11, fetch adapter in `src/app/api/trpc/[trpc]/route.ts`):

- `init.ts` creates tRPC with superjson ([ADR-0011](./0011-superjson.md)), `isDev` off in production, and an `errorFormatter` that:
  - for validation errors, uses the first rule message ("Title is required") and adds `zodError` (`fieldErrors`, `formErrors`);
  - in production, replaces the message of unexpected errors with "Internal server error".
- `procedures.ts` defines `publicProcedure` (maps domain errors) and `mutationProcedure` (also rate limited, [ADR-0012](./0012-rate-limit-mutations.md)).
- `middlewares/domain-error.ts` maps `DomainError.kind` to tRPC codes: `not_found` → `NOT_FOUND`, `invalid_input` → `BAD_REQUEST`. The map is typed with `satisfies Record<DomainErrorKind, ...>`, so a new kind without a code fails typecheck.
- The context carries `taskService`, `mutationRateLimiter` and `clientKey`. Tests build their own context through `createTestCaller()`.
- The route handler logs only `INTERNAL_SERVER_ERROR`, without the request input.
- Server modules import `server-only`, so importing them from client code fails the build. Vitest aliases it to a no-op stub.

Client: the official TanStack React Query integration, consumed only through feature hooks. It is set up with the frontend foundation and extends this ADR.

## Consequences

- The contract is the `AppRouter` type. Clients import it with `import type`, so no server code reaches the browser.
- tRPC is not REST: queries are `GET /api/trpc/<path>?input=...`, mutations `POST`, payloads are superjson-encoded. A mutation sent as `GET` gets `405`.
- Only TypeScript clients in this repository get the types. Other clients would need a separate, language-neutral contract.
- Router tests use `createCaller` (fast, no HTTP). The route handler has its own tests with real `Request` objects for status codes and the wire format.
