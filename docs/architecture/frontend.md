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
| Loading (next pages)      | 2 skeleton cards below the list, `aria-busy` on the list, "Loading more tasks…" announced    |
| Empty                     | `TaskList` renders `EmptyState` ("No tasks yet") with a "New task" link                      |
| Error on the server       | `fetchInfiniteQuery` throws → `src/app/error.tsx`                                            |
| Error on a client refetch | `useSuspenseInfiniteQuery` keeps the data already shown                                      |

There is no `loading.tsx` for `/tasks`. With one, Next.js streams the skeleton first, and the HTML without JavaScript shows the skeleton instead of the tasks.

## Infinite scroll

```
TaskList
  ├─ cards for every loaded page        useTaskList(): tasks = pages.flatMap(items)
  ├─ TaskListSkeleton (2)                while the next page loads
  └─ LoadMore                            sentinel + status + buttons
       IntersectionObserver (400 px before the end) → loadMore()
         └─ fetchNextPage() → GET /api/trpc/task.list?input={…, cursor: nextCursor}
```

- The first page comes from SSR; only the next pages are fetched in the browser, each with the `nextCursor` of the previous one ([ADR-0009](../adr/0009-cursor-pagination.md)).
- Loading starts 400 px before the end of the list, so scrolling rarely waits.
- The observer is recreated after each page. If the end is still in view (a tall screen), the next page loads at once, until the screen is full or nothing is left.
- `loadMore()` does nothing while a page is loading or when there is no next page, so a fast scroll cannot request the same page twice.
- After a failure, loading stops: "Couldn't load more tasks." and **Try again**, instead of retrying in a loop.
- A visible **Load more** button does the same as scrolling, for keyboard and screen reader users.
- "You're all caught up" appears at the end once more than one page was loaded; a list that fits in one page needs no end marker.
- Deleting a task refetches every loaded page in order, so the list stays complete and in order.

Verified in a production build with headless Edge (30 seeded tasks): 10 → 20 → 30 cards with two next-page requests at 1280 and 360 px, then the end message; at 1280×3200 the list fills itself to 30 without scrolling; no console errors.

## Deleting a task

```
TaskCard
  └─ DeleteTaskButton              trash icon button → ConfirmDialog (native <dialog>)
       └─ useDeleteTask()          src/features/tasks/hooks/use-delete-task.ts
            └─ trpc.task.delete    POST /api/trpc/task.delete
                 onSuccess / NOT_FOUND → invalidate task.list → GET /api/trpc/task.list
```

| Result                                        | Dialog     | Feedback                                             | List                        |
| --------------------------------------------- | ---------- | ---------------------------------------------------- | --------------------------- |
| Deleted                                       | closes     | toast "Task deleted"                                 | refetched; the card is gone |
| `NOT_FOUND` (deleted elsewhere)               | closes     | toast "This task was already deleted."               | refetched                   |
| Any other error (rate limit, network, server) | stays open | inline alert with the message; Delete can be retried | unchanged                   |

- The mutation stays pending until the list refetch finishes (the invalidation runs inside `onSuccess`), so the button spinner covers the whole action.
- The dialog opens with focus on **Cancel**, the safe choice. Escape and a click on the backdrop close it, and the browser returns focus to the trash button. While the request is in flight, both are blocked.
- After a successful delete the card unmounts, so focus falls back to the page; the toast is announced through its `aria-live` region.

Verified in a production build with headless Edge at 1280 and 360 px: open, Escape, backdrop click, delete and "already deleted" all behave as above, with only `task.delete` and `task.list` requests and no console errors.

## Error messages

`src/lib/get-error-message.ts` is the single place that turns errors into copy:

| Error                                                                              | Message                                                                                          |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| tRPC error with an expected code (`NOT_FOUND`, `BAD_REQUEST`, `TOO_MANY_REQUESTS`) | the server's message, written for people ([backend error contract](./backend.md#error-contract)) |
| `INTERNAL_SERVER_ERROR`                                                            | the caller's fallback, or "Something went wrong. Try again."                                     |
| No response (network down, server unreachable)                                     | "Can't reach the server. Check your connection and try again."                                   |
| Anything else                                                                      | the fallback                                                                                     |

`hasErrorCode(error, code)` lets hooks branch on a code without touching tRPC types.

## Dates

The server and the browser can be in different time zones. `RelativeTime` renders a stable UTC date on the server ("Dec 4, 2026"), then switches to the relative label ("2 minutes ago") and a local-time tooltip after mount, and refreshes every minute. This avoids hydration mismatches without a date library (`src/lib/format-date.ts`, `Intl`).

## Bundle

Client code imports task constants from `src/shared/task-constants.ts`, not from the Zod schema module. Importing one constant from `task.schema.ts` pulled Zod into the list page: the route went from 113 kB to 16 kB after the split. The form needs Zod and imports the schema on purpose.
