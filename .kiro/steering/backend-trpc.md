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

Each backend module in `src/server/modules/<name>/`. The `tasks` module is the reference implementation.

| File                             | Responsibility                                                          | Depends on              |
| -------------------------------- | ----------------------------------------------------------------------- | ----------------------- |
| `<name>.entity.ts`               | domain type(s)                                                          | shared types only       |
| `<name>.errors.ts`               | domain errors extending `DomainError` (`src/server/errors`)             | `DomainError`           |
| `<name>.repository.ts`           | repository **interface** (async)                                        | entity                  |
| `in-memory-<name>.repository.ts` | implementation; returns copies                                          | interface               |
| `<name>.service.ts`              | `create<Name>Service(deps)`: use cases and rules that need stored state | interface, errors       |
| `<name>.module.ts`               | wiring: `globalThis` repository singleton, `get<Name>Service()`         | everything above        |
| `<name>.router.ts`               | tRPC procedures: input schema, call service, return                     | service, shared schemas |
| `<name>.test-utils.ts`           | test factories (`makeTask`, clocks); never imported by app code         | entity                  |

The router is transport only: no business rules. The service never imports `@trpc/*`, Next.js or React.

## Validation

- Input rules live in `src/shared/schemas` (Zod). They are the single gate: the service trusts its typed input (`z.output<...>`) and does not validate again.
- Every entry point (tRPC procedure) parses with these schemas through `.input()`.
- Write inputs use `z.strictObject` so clients cannot send server-owned fields (`id`, `createdAt`). The list input uses `z.object` because tRPC infinite queries add keys next to `cursor`.
- Strings are trimmed before length checks and have `max` lengths. Limits are exported constants.

## Procedures

- Queries for reads, mutations for writes. Never a mutation through `GET`.
- The service comes from the context (`ctx.taskService`), not from a module import, so tests can inject a fresh repository.
- Return domain objects as they are; `superjson` handles `Date`.

## Errors

- Business failures throw **domain errors** (`TaskNotFoundError`, `InvalidTaskCursorError`). Each has a transport-neutral `kind`: `not_found` or `invalid_input`.
- One tRPC middleware maps `kind` to a `TRPCError` code (`not_found` → `NOT_FOUND`, `invalid_input` → `BAD_REQUEST`). Do not build `TRPCError` inside services, and do not map errors per procedure. A new error class needs no mapping change.
- `errorFormatter` adds Zod `fieldErrors` to `error.data` and strips stack traces in production.
- Messages are for humans: "Task not found", not "Error 404".

## In-memory storage

- The repository instance lives on `globalThis` (in `<name>.module.ts`) so the API route handler and Server Components share one instance, and it survives HMR in development.
- The repository returns copies, so callers cannot mutate internal state by reference.
- Pagination is cursor-based: input `{ limit, cursor? }`, output `{ items, nextCursor }`, ordered by `createdAt` descending with `id` as tiebreaker. The cursor is an opaque position (`task-cursor.ts`), never an index.
- With `SEED_TASKS=true` (default `false`) the store starts with 30 sample tasks (`task.seed.ts`).
- Environment variables are declared and validated in `src/config/env.ts` and documented in `docs/technical/environment-variables.md` and `.env.example`. Add new ones in all three places.

## Security

- Validate every input at the boundary, even for "internal" calls.
- Rate-limit mutations through a tRPC middleware.
- Never log task content or request bodies; log error codes and ids.
- Environment variables are read through `src/config/env.ts` only.
- Swagger UI is served only when `ENABLE_API_DOCS=true`, with locally hosted assets.

## Testing

- Schemas: rules and messages.
- Service: a fresh `InMemoryTaskRepository` and a ticking clock per test; inputs go through the shared schema first, as they do behind the router.
- Router: tests through `createCaller` with a test context; assert error codes, not just "throws".
