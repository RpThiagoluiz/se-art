# Frontend architecture

## Routes

| Route              | File                               | Rendering                                                          |
| ------------------ | ---------------------------------- | ------------------------------------------------------------------ |
| `/`                | `next.config.ts` → `redirects()`   | 307 to `/tasks`, before any rendering                              |
| `/tasks`           | `src/app/tasks/page.tsx`           | SSR: the first page of tasks is in the HTML                        |
| `/tasks/new`       | `src/app/tasks/new/page.tsx`       | SSR of an empty form                                               |
| `/tasks/[id]/edit` | `src/app/tasks/[id]/edit/page.tsx` | SSR: the form is filled with the task; unknown or invalid id → 404 |
| any unknown path   | `src/app/not-found.tsx`            | 404 "Page not found"                                               |
| unexpected failure | `src/app/error.tsx`                | "Something went wrong" + "Try again"                               |

Every page renders per request (`dynamic = "force-dynamic"` in the root layout), because the CSP nonce is per request ([ADR-0014](../adr/0014-security-headers-and-csp.md)) and tasks live in server memory.

## Layers

```
src/app/tasks/page.tsx            Server Component: fetch, then compose
  └─ <HydrateClient>              sends the server cache to the browser
       └─ TaskList                'use client' feature component
            └─ useTaskList()      feature hook: the only layer that knows tRPC
                 └─ useTRPC()     src/trpc/client.tsx (TanStack Query + httpBatchLink)
            └─ TaskCard → Card, TaskStatusPill → StatusPill, LocalDateTime, IconButtonLink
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
- `loadMore()` does nothing while the list query is fetching (a next page **or** a refresh) or when there is no next page. A fast scroll cannot request the same page twice, and a scroll during the refresh after a delete cannot start a next page from a cursor that the refresh is about to replace. That race brought a deleted card back in about one of five runs in Edge: TanStack Query cancels the refresh when `fetchNextPage` starts, so the stale pages stayed.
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
- After a delete (`deleted` or `already-deleted`), focus moves to the title link of the next card, or of the previous card when the last one was deleted, or to the empty state's **New task** link when no task is left. Without this, the trash button disappears with its card and focus falls back to the page, so a keyboard or screen reader user loses their place. The toast is announced through its `aria-live` region.
- `TaskList` owns this: `DeleteTaskButton` reports the delete through `onDeleted`, and `TaskList` picks the neighbor from the list it showed, keeps it in a ref and focuses it once the deleted card has left the DOM. The list refresh and the end of `deleteTask` can arrive in either order, so it tries at both moments. Cards register their title links through a callback ref with a cleanup, so "still mounted" is a `Map` lookup. Verified in Edge with the keyboard only (trash → Enter → Tab → Enter), five runs: focus lands on the next card's title, or the previous one after deleting the last card, with a visible focus ring.

Verified in a production build with headless Edge at 1280 and 360 px: open, Escape, backdrop click, delete and "already deleted" all behave as above, with only `task.delete` and `task.list` requests and no console errors.

## Forms

Create and edit share one form. The pages are Server Components; two small client components connect the form to a hook. How to build or change the form, step by step: [form guide](../frontend/forms.md).

```
/tasks/new           CreateTaskForm  → useCreateTask()       → trpc.task.create
/tasks/[id]/edit     EditTaskForm    → useTask(id)           → trpc.task.getById (SSR + HydrateClient)
                                     → useUpdateTask(id)     → trpc.task.update
                          └─ TaskForm (react-hook-form + zodResolver)
                               FormField + Input / Textarea, SegmentedControl, Alert, Button
```

### Validation

- `TaskForm` validates with `taskFormSchema`: the rules of `createTaskInputSchema`, which the server uses, plus an optional status ([ADR-0007](../adr/0007-zod-as-the-single-validation-source.md), [ADR-0021](../adr/0021-react-hook-form.md)).
- Every task starts as `pending`, so the create page has no status field (`showStatus` is off) and `useCreateTask` sends only `title` and `description`. The server rejects a `status` on `task.create`. The edit page shows the status and sends every field to `task.update`.
- The resolver runs in `raw` mode: the form submits the values as typed, and the server trims the title and turns an empty description into `null`.
- Mode `onTouched`: a field shows its error after the user leaves it, then updates while they type. Submit is never disabled for validation; an invalid submit shows every message and focuses the first invalid field.
- Every field reserves one line under the control for its message (and the description's `n/1000` counter). Without it, leaving an empty title on the way to **Create task** showed the error, pushed the button down between mouse-down and mouse-up, and the click was lost. Reserving the line keeps every control in place.

### Submitting

`TaskForm` takes `onSubmit(values) → Promise<SaveTaskResult>`. The hooks call the mutation and return one of:

| Result                                                      | Form                                                               | Hook                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `saved`                                                     | stays locked until the page changes                                | toast "Task created" / "Changes saved", then `router.push("/tasks")` |
| `failed` with `fieldErrors` (server `BAD_REQUEST`)          | `setError` under each field; focus on the first                    | —                                                                    |
| `failed` without field errors (rate limit, network, server) | `Alert` at the top of the form until the next submit               | —                                                                    |
| `not-found` (edit only)                                     | `Alert` "This task no longer exists." with a link back to the list | refreshes the list                                                   |

- While the request is in flight, the button shows a spinner and "Saving…", text fields are read-only and the status radios are disabled. After `saved`, the form stays in that state (`isSubmitSuccessful`) until the navigation finishes, so the user cannot submit twice.
- `onSuccess` invalidates `task.list` and, on update, writes the returned task into the `getById` cache. The invalidation runs inside `onSuccess`, so the spinner covers it.
- Components never see tRPC errors: `toSaveTaskFailure()` (`src/features/tasks/save-task-result.ts`) maps them, using `getFieldErrors()` and `getErrorMessage()`.

### Server rendering

- The edit page awaits `fetchQuery(trpc.task.getById.queryOptions({ id }))`, and `useTask(id)` reads the same `{ id }` key, so the browser does not fetch the task again.
- `NOT_FOUND` (unknown id) and `BAD_REQUEST` (an id that is not a UUID) become `notFound()`, which answers 404 before any HTML is sent.
- Inputs also get `defaultValue`/`defaultChecked`, so the HTML already shows the task before react-hook-form takes over.

Verified in a production build with headless Edge: title focused on `/tasks/new`; an empty submit shows "Title is required" and keeps focus on the title; create and edit return to the list with their toasts; an emptied description is saved as `null`; unknown and invalid ids answer 404; at 360 px the actions are full width with **Save changes** on top and the segments are 44 px tall; no console or CSP errors.

## Motion

CSS only, behind the `motion-safe:` variant, so `prefers-reduced-motion: reduce` turns every animation off. Keyframes are tokens in `src/app/globals.css`; the full table is in `.kiro/steering/ui-ux.md`.

- **Cards** fade in with a 6 px rise (180 ms), but only when mounted after hydration. `TaskCard` reads `useHydrated()` once, at mount: during hydration it is `false`, so the server-rendered first page shows at once; cards from the next pages and from client navigations get the animation.
- **Dialog**: fade and scale 0.98 → 1 with a backdrop fade when it opens (150 ms); it closes at once.
- **Buttons** shrink slightly while pressed (scale 0.98, icon buttons 0.95, 100 ms).
- A deleted card has no exit animation: it would have to stay in the DOM until the animation ends, which means delaying the list refresh.

Verified in a production build with headless Edge: first-page cards `animation-name: none`, next-page cards `card-in`, dialog `dialog-in` with backdrop `fade-in`, pressed buttons at scale 0.98; with `prefers-reduced-motion: reduce` every one of them is `none` and the scale stays unset.

## Error messages

`src/lib/get-error-message.ts` is the single place that turns errors into copy:

| Error                                                                              | Message                                                                                          |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| tRPC error with an expected code (`NOT_FOUND`, `BAD_REQUEST`, `TOO_MANY_REQUESTS`) | the server's message, written for people ([backend error contract](./backend.md#error-contract)) |
| `INTERNAL_SERVER_ERROR`                                                            | the caller's fallback, or "Something went wrong. Try again."                                     |
| No response (network down, server unreachable)                                     | "Can't reach the server. Check your connection and try again."                                   |
| Anything else                                                                      | the fallback                                                                                     |

`hasErrorCode(error, code)` lets hooks branch on a code without touching tRPC types. `getFieldErrors(error)` returns the per-field messages of a validation error (`data.zodError.fieldErrors`), or `{}`.

## Dates

Cards show the creation date and time in the US format: "Dec 4, 2026, 3:45 PM". The server and the browser can be in different time zones, so `LocalDateTime` (`src/components/ui/local-date-time.tsx`) renders the time in UTC on the server ("Dec 4, 2026, 6:45 PM UTC") and switches to the browser's local time right after hydration. `useSyncExternalStore` returns its server snapshot during hydration, so React sees no mismatch; a card rendered later in the browser (next pages, client navigation) shows the local time at once. Formatting lives in `src/lib/format-date.ts` (`Intl.DateTimeFormat("en-US")`); no date library.

## Bundle

Client code imports task constants from `src/shared/task-constants.ts`, not from the Zod schema module. Importing one constant from `task.schema.ts` pulled Zod into the list page: the route went from 113 kB to 16 kB after the split. The form needs Zod and imports the schema on purpose: `/tasks/new` and `/tasks/[id]/edit` are about 116–119 kB (Zod and react-hook-form), and the list page stays at about 10 kB.
