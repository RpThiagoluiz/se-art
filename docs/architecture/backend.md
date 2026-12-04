# Backend architecture

## Layers

```
HTTP request
  └─ src/app/api/trpc/[trpc]/route.ts      fetch adapter, GET (queries) + POST (mutations)
       └─ src/server/trpc/context.ts        taskService, mutationRateLimiter, clientKey
            └─ procedures.ts                publicProcedure / mutationProcedure
                 ├─ middlewares/domain-error.ts   DomainError.kind → TRPCError code
                 └─ middlewares/rate-limit.ts     mutations only
                      └─ modules/tasks/task.router.ts     .input(shared Zod schema) → service
                           └─ task.service.ts              use cases, throws domain errors
                                └─ TaskRepository          interface (port)
                                     └─ InMemoryTaskRepository   one instance per process (globalThis)
```

Dependencies point inward. The service and the repository know nothing about tRPC, HTTP or Next.js. Decisions: [ADR-0008](../adr/0008-in-memory-repository-behind-an-interface.md), [ADR-0010](../adr/0010-trpc-api-layer.md).

Every request first passes `src/middleware.ts`, which sets a per-request Content-Security-Policy and nonce; `next.config.ts` adds the static security headers ([ADR-0014](../adr/0014-security-headers-and-csp.md), [security overview](../technical/security.md)).

## Operational endpoints

A plain route handler, outside tRPC ([ADR-0013](../adr/0013-health-endpoint.md)):

| Route             | Response                                                                             |
| ----------------- | ------------------------------------------------------------------------------------ |
| `GET /api/health` | `200 { status: "ok", version, uptimeSeconds, timestamp }`, `Cache-Control: no-store` |

## Procedures

All under the `task` router. Input rules come from `src/shared/schemas/task.schema.ts` ([ADR-0007](../adr/0007-zod-as-the-single-validation-source.md)).

| Procedure      | Type     | Input                                                    | Returns                                         | Errors                                          |
| -------------- | -------- | -------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| `task.list`    | query    | `{ limit?: 1–50 (default 10), cursor?: string \| null }` | `{ items: Task[], nextCursor: string \| null }` | `BAD_REQUEST` (invalid cursor or limit)         |
| `task.getById` | query    | `{ id: uuid }`                                           | `Task`                                          | `BAD_REQUEST`, `NOT_FOUND`                      |
| `task.create`  | mutation | `{ title, description? }`                                | `Task` with `status: "pending"`                 | `BAD_REQUEST`, `TOO_MANY_REQUESTS`              |
| `task.update`  | mutation | `{ id, title?, description?, status? }`                  | `Task`                                          | `BAD_REQUEST`, `NOT_FOUND`, `TOO_MANY_REQUESTS` |
| `task.delete`  | mutation | `{ id: uuid }`                                           | the deleted `Task`                              | `BAD_REQUEST`, `NOT_FOUND`, `TOO_MANY_REQUESTS` |

- `list` returns newest first; pass `nextCursor` back to get the next page ([ADR-0009](../adr/0009-cursor-pagination.md)).
- `update` is partial: an absent field is unchanged; `description: null` or `""` clears it.
- Every task starts as `pending`: `create` sets it, and the status changes only through `update`.
- Write inputs reject unknown keys, so `id` and `createdAt` cannot be set by clients, and `create` rejects a `status` with `BAD_REQUEST`.

## Wire format

| Call                   | HTTP                                               |
| ---------------------- | -------------------------------------------------- |
| query                  | `GET /api/trpc/task.list?input=<superjson>`        |
| mutation               | `POST /api/trpc/task.create` with a superjson body |
| mutation sent as `GET` | `405`                                              |

Payloads are superjson-encoded ([ADR-0011](../adr/0011-superjson.md)), so `createdAt` arrives as a `Date`:

```json
{ "json": { "title": "Write docs" } }
```

## Error contract

Every error response has `message` and `data.code`, `data.httpStatus`, `data.zodError`.

| Cause                                             | Code                    | HTTP | `message`                                             | `data.zodError`                                                     |
| ------------------------------------------------- | ----------------------- | ---- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| Input fails a schema rule                         | `BAD_REQUEST`           | 400  | first rule message, e.g. "Title is required"          | `{ fieldErrors: { title: ["Title is required"] }, formErrors: [] }` |
| Invalid pagination cursor                         | `BAD_REQUEST`           | 400  | "Invalid pagination cursor"                           | `null`                                                              |
| Task does not exist                               | `NOT_FOUND`             | 404  | "Task not found"                                      | `null`                                                              |
| More than 30 mutations per minute from one client | `TOO_MANY_REQUESTS`     | 429  | "Too many changes in a short time. Try again in N s." | `null`                                                              |
| Unexpected failure                                | `INTERNAL_SERVER_ERROR` | 500  | "Internal server error" in production                 | `null`                                                              |

- Stack traces are only included outside production.
- Only unexpected failures are logged on the server, without the request input.
- The frontend uses `data.zodError.fieldErrors` for messages next to form fields, and `message` for toasts.

Rate limiting details and limits: [ADR-0012](../adr/0012-rate-limit-mutations.md).

## Tests

| File                                     | Level                                                                                     |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/shared/schemas/task.schema.test.ts` | input rules and messages                                                                  |
| `src/server/modules/tasks/*.test.ts`     | repository, cursor, service, module wiring, router through `createCaller`                 |
| `src/server/trpc/rate-limit.test.ts`     | limiter windows                                                                           |
| `src/app/api/trpc/[trpc]/route.test.ts`  | real `Request`s: status codes, superjson, error shape, 405, 429, production error masking |
