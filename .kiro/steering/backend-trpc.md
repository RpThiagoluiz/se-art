---
inclusion: fileMatch
fileMatchPattern:
  [
    "src/server/**",
    "src/shared/**",
    "src/app/api/**",
    "src/middleware.ts",
    "src/config/**",
  ]
---

# Backend and tRPC

## Module layout

Each backend module in `src/server/modules/<name>/`:

| File                             | Responsibility                                      | Depends on              |
| -------------------------------- | --------------------------------------------------- | ----------------------- |
| `<name>.entity.ts`               | domain type(s)                                      | nothing                 |
| `<name>.errors.ts`               | domain error classes (`TaskNotFoundError`)          | nothing                 |
| `<name>.repository.ts`           | repository **interface**                            | entity                  |
| `in-memory-<name>.repository.ts` | implementation                                      | interface               |
| `<name>.service.ts`              | use cases and business rules                        | interface, errors       |
| `<name>.router.ts`               | tRPC procedures: input schema, call service, return | service, shared schemas |

The router is transport only: no business rules. The service never imports `@trpc/*`.

## Procedures

- Every procedure declares `.input()` with a schema from `src/shared/schemas`. Strings have `max` lengths; objects are strict.
- Queries for reads, mutations for writes. Never a mutation through `GET`.
- The service comes from the context (`ctx.taskService`), not from a module import, so tests can inject a fresh repository.
- Return domain objects as they are; `superjson` handles `Date`.

## Errors

- Business failures throw **domain errors** in the service.
- One middleware maps domain errors to `TRPCError` (`TaskNotFoundError` → `NOT_FOUND`). Do not build `TRPCError` inside services, and do not map errors per procedure.
- `errorFormatter` adds Zod `fieldErrors` to `error.data` and strips stack traces in production.
- Messages are for humans: "Task not found", not "Error 404".

## In-memory storage

- The repository instance lives on `globalThis` so the API route handler and Server Components share one instance, and it survives HMR in development.
- The repository returns copies, so callers cannot mutate internal state by reference.
- Pagination is cursor-based: input `{ limit, cursor? }`, output `{ items, nextCursor }`, ordered by `createdAt` descending with `id` as tiebreaker.

## Security

- Validate every input at the boundary, even for "internal" calls.
- Rate-limit mutations through a tRPC middleware.
- Never log task content or request bodies; log error codes and ids.
- Environment variables are read through `src/config/env.ts` only.
- Swagger UI is served only when `ENABLE_API_DOCS=true`, with locally hosted assets.

## Testing

- Service: unit tests with a fresh in-memory repository per test.
- Router: tests through `createCaller` with a test context; assert error codes, not just "throws".
