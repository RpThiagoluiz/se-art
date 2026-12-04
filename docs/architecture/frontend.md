# Frontend architecture

## Routes

| Route              | File                             | Rendering                                   |
| ------------------ | -------------------------------- | ------------------------------------------- |
| `/`                | `next.config.ts` → `redirects()` | 307 to `/tasks`, before any rendering       |
| `/tasks`           | `src/app/tasks/page.tsx`         | SSR: the first page of tasks is in the HTML |
| any unknown path   | `src/app/not-found.tsx`          | 404 "Page not found"                        |
| unexpected failure | `src/app/error.tsx`              | "Something went wrong" + "Try again"        |

Every page renders per request (`dynamic = "force-dynamic"` in the root layout), because the CSP nonce is per request ([ADR-0014](../adr/0014-security-headers-and-csp.md)) and tasks live in server memory.

## Layers

```
src/app/tasks/page.tsx            Server Component: fetch, then compose
  └─ <HydrateClient>              sends the server cache to the browser
       └─ TaskList                'use client' feature component
            └─ useTaskList()      feature hook: the only layer that knows tRPC
                 └─ useTRPC()     src/trpc/client.tsx (TanStack Query + httpBatchLink)
            └─ TaskCard → Card, TaskStatusPill → StatusPill, RelativeTime, IconButtonLink
```

| Layer              | Folder                                       | Rule                                                        |
| ------------------ | -------------------------------------------- | ----------------------------------------------------------- |
| Pages              | `src/app/**`                                 | thin: fetch on the server, compose feature components       |
| Feature components | `src/features/<name>/components`             | render data from hooks; never import tRPC or TanStack Query |
| Feature hooks      | `src/features/<name>/hooks`                  | call `useTRPC()`; add toasts, invalidation, error mapping   |
| Shared UI          | `src/components/ui`, `src/components/layout` | presentational; props only                                  |

The boundaries are ESLint errors (`eslint.config.mjs`). Decisions: [ADR-0017](../adr/0017-trpc-client-with-tanstack-query.md), [ADR-0018](../adr/0018-design-tokens-and-ui-primitives.md).

## How the list reaches the screen

```
Browser ── GET /tasks ──▶ Next.js server
                            page.tsx
                              getQueryClient().fetchInfiniteQuery(trpc.task.list…(TASK_LIST_INPUT))
                                └─ router called in-process (no HTTP), same store as /api/trpc
                              render HTML with the 10 newest tasks
                              dehydrate the cache into the response (superjson keeps Date)
Browser ◀── HTML + cache ───
  hydrate: useSuspenseInfiniteQuery(trpc.task.list…(TASK_LIST_INPUT)) finds the data
           → no request to /api/trpc on load
```

Rules that make this work:

- **Same input on both sides.** `TASK_LIST_INPUT` and `getNextTaskPageParam` live in `src/features/tasks/task-list-query.ts` and are imported by the page and the hook. A different input would be a different query key, and the browser would fetch again.
- **Fresh on arrival.** `staleTime` is 30 s, so hydrated data is not refetched right away.
- **One QueryClient per request** on the server (`cache()`), one per tab in the browser.

Verified in a production build with headless Edge: `/tasks` HTML contains the 10 task cards, the browser makes no tRPC request on load, and there are no hydration or CSP warnings.

## Loading, empty and error

| State                     | How                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| Loading (first page)      | none: the server awaits the data before sending HTML. Reading from memory takes microseconds |
| Empty                     | `TaskList` renders `EmptyState` ("No tasks yet") with a "New task" link                      |
| Error on the server       | `fetchInfiniteQuery` throws → `src/app/error.tsx`                                            |
| Error on a client refetch | `useSuspenseInfiniteQuery` keeps the data already shown                                      |

There is no `loading.tsx` for `/tasks`. With one, Next.js streams the skeleton first, and the HTML without JavaScript shows the skeleton instead of the tasks.

## Dates

The server and the browser can be in different time zones. `RelativeTime` renders a stable UTC date on the server ("Dec 4, 2026"), then switches to the relative label ("2 minutes ago") and a local-time tooltip after mount, and refreshes every minute. This avoids hydration mismatches without a date library (`src/lib/format-date.ts`, `Intl`).

## Bundle

Client code imports task constants from `src/shared/task-constants.ts`, not from the Zod schema module. Importing one constant from `task.schema.ts` pulled Zod into the list page: the route went from 113 kB to 16 kB after the split. The form needs Zod and imports the schema on purpose.
