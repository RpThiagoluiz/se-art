# ADR-0011: superjson as the tRPC transformer

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

Tasks have `createdAt: Date`. JSON has no date type: without a transformer, the server sends an ISO string while TypeScript on the client still says `Date`. The type would lie, and calls like `createdAt.getTime()` would fail at run time.

## Options considered

| Option                                       | Pros                                                                                         | Cons                                                                                     |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ISO strings in the API (`createdAt: string`) | plain JSON; readable payloads                                                                | conversions on both sides; easy to forget; the domain type changes for transport reasons |
| Epoch numbers                                | compact                                                                                      | same conversions; less readable                                                          |
| superjson                                    | documented by tRPC; keeps `Date`, `Map`, `Set`, `undefined` across the wire; types stay true | payloads carry a `meta` section; every link and the SSR hydration must use it            |

## Decision

superjson, configured on the server in `initTRPC.create({ transformer: superjson })`.

It must be configured in three places in total. The other two arrive with the frontend:

1. Server: `initTRPC.create({ transformer })` (done).
2. Client link: `httpBatchLink({ transformer: superjson })`.
3. SSR hydration: `serializeData` / `deserializeData` in the QueryClient factory.

## Consequences

- `createdAt` is a `Date` everywhere. The route handler tests check it over real HTTP.
- Raw payloads look like `{"json": {...}, "meta": {"values": {"createdAt": ["Date"]}}}`. Harder to read in the browser's Network tab.
- Missing any of the three places breaks a different path (HTTP or SSR). Listed in the project's pitfalls and in the frontend steering.
