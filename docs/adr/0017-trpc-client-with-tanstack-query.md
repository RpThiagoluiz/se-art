# ADR-0017: tRPC client with TanStack Query

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

The frontend must consume the tRPC API ([ADR-0010](./0010-trpc-api-layer.md)), pre-load the task list with SSR, show loading, success and error states, and load more tasks while scrolling. Data fetched on the server must reach the browser without a second request, and `createdAt` must stay a `Date` on both paths.

## Options considered

| Option                                                 | Pros                                                                                                                                              | Cons                                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Vanilla `@trpc/client` + `useState`/`useEffect`        | no extra library                                                                                                                                  | hand-written loading/error state, cache, retries, invalidation and infinite pages     |
| Classic `@trpc/react-query` (`trpc.x.useQuery`)        | familiar                                                                                                                                          | the older integration; tRPC now documents the TanStack integration for the App Router |
| `@trpc/tanstack-react-query` + `@tanstack/react-query` | official App Router setup; native TanStack options (`queryOptions`, `infiniteQueryOptions`, `mutationOptions`); generated query keys; SSR helpers | two more packages; hydration rules to respect                                         |

## Decision

`@trpc/client`, `@trpc/tanstack-react-query` and `@tanstack/react-query`, all `@trpc/*` packages on the same version. Three files in `src/trpc/`:

| File              | Role                                                                                                                                                                                                                             |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `query-client.ts` | `makeQueryClient()`: `staleTime` 30 s; superjson in `dehydrate.serializeData` / `hydrate.deserializeData`; pending queries are dehydrated too; errors are not redacted (Next.js needs the digest)                                |
| `client.tsx`      | `'use client'`. `TRPCReactProvider` (QueryClient + tRPC client with `httpBatchLink` and superjson), `useTRPC()`. One QueryClient per browser tab, a new one per SSR render. The router type comes from `routerType<AppRouter>()` |
| `server.tsx`      | `server-only`. `getQueryClient` (one per request through React `cache`), the `trpc` options proxy bound to the router in-process (no HTTP hop), `HydrateClient`                                                                  |

superjson is now wired in all three places ([ADR-0011](./0011-superjson.md)): server init, client link and hydration.

Components never import `@/trpc/*` or `@tanstack/*`; feature hooks do. ESLint enforces it (`structure.md`, import rules).

## Consequences

- Verified with a temporary page in a production build and a headless browser: the server prefetched the list; the browser rendered it from the hydrated cache with **no** `task.list` request; `createdAt` was a `Date` after hydration and after a client fetch (`task.getById` through `httpBatchLink`); no console or CSP errors.
- Query keys come from the procedure path and input. The server and the client must use the same input object, or the client misses the cache and fetches again. The task list uses one shared input constant.
- `client-only` is not installed: `'use client'` already makes `client.tsx` a client module.
