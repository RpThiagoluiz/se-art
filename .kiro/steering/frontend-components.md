---
inclusion: fileMatch
fileMatchPattern:
  [
    "src/app/**/*.tsx",
    "src/features/**",
    "src/components/**",
    "src/trpc/**",
    "src/lib/**",
    "src/app/globals.css",
  ]
---

# Frontend and Components

## Data access

- Use the official tRPC + TanStack Query integration: `useTRPC()` with `queryOptions`, `infiniteQueryOptions`, `mutationOptions`, `pathFilter`. No custom API or service wrapper on top of tRPC, and never `fetch('/api/trpc/...')` by hand.
- **Components never import `@/trpc/*` or `@tanstack/*`.** Feature hooks in `features/<name>/hooks/` are the only frontend code that talks to tRPC.
- A hook adds behavior around the call: toast, cache invalidation, error mapping, shared inputs. Thin read hooks (`useTask(id)`) exist to keep that boundary consistent.
- SSR: Server Components use `@/trpc/server` (await the query, then wrap in `HydrateClient`). The server and the client use the **same input constant**, so the query key matches and the client does not refetch.
- Types come from `AppRouter` and `z.infer`. Never redeclare a server type on the client.
- These boundaries are ESLint errors (`@typescript-eslint/no-restricted-imports` in `eslint.config.mjs`). Do not disable them; move the code to the right layer instead.

### tRPC bindings (`src/trpc/`)

| File              | Use from                           | Content                                                                                           |
| ----------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| `query-client.ts` | both                               | `makeQueryClient()`: `staleTime` 30 s, superjson in dehydrate/hydrate, pending queries dehydrated |
| `client.tsx`      | feature hooks; `app/providers.tsx` | `TRPCReactProvider`, `useTRPC()`; `httpBatchLink` with superjson                                  |
| `server.tsx`      | Server Components (`page.tsx`)     | `getQueryClient()` (per request), `trpc` options proxy (in-process calls), `HydrateClient`        |

Server Component pattern (`src/app/tasks/page.tsx` is the reference):

```tsx
export default async function TasksPage() {
  await getQueryClient().fetchInfiniteQuery(
    trpc.task.list.infiniteQueryOptions(TASK_LIST_INPUT, {
      getNextPageParam: getNextTaskPageParam,
    }),
  );
  return (
    <HydrateClient>
      <TaskList />
    </HydrateClient>
  );
}
```

- Use `fetch*Query` (throws) on the server, not `prefetch*Query` (swallows errors): a server failure must reach `error.tsx`.
- Read prefetched data with `useSuspenseQuery` / `useSuspenseInfiniteQuery` in the hook: data is always defined, and a later refetch error keeps what is shown.
- No `loading.tsx` on SSR pages whose data is fast: it streams the skeleton first and the HTML without JavaScript shows the skeleton instead of the content.
- Query inputs live in `src/features/<name>/<name>-...-query.ts` and are imported by the page and the hook.

`app/providers.tsx` mounts `TRPCReactProvider` and the sonner `Toaster` once, in the root layout.

## Feature folder (`src/features/tasks/`)

| Path                  | Content                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`            | `Task`, `TaskPage` from `inferRouterOutputs<AppRouter>` (type-only import)                                                                                                                                                                                                                                                                                                                            |
| `task-list-query.ts`  | `TASK_LIST_INPUT`, `getNextTaskPageParam` (shared by page and hook)                                                                                                                                                                                                                                                                                                                                   |
| `task-status.ts`      | `TASK_STATUS_LABELS` (display copy)                                                                                                                                                                                                                                                                                                                                                                   |
| `task-form-values.ts` | `TaskFormValues` (`z.input` of `taskFormSchema`: title, description, optional status), `EMPTY_TASK_FORM_VALUES` (no status), `toTaskFormValues(task)`                                                                                                                                                                                                                                                 |
| `save-task-result.ts` | `SaveTaskResult` (`saved`, `not-found`, `failed` with `message` and `fieldErrors`), `toSaveTaskFailure(error, fallback)`                                                                                                                                                                                                                                                                              |
| `hooks/`              | `useTaskList()` (tasks of every loaded page, `hasMore`, `isLoadingMore`, `loadMoreFailed`, `loadMore()` guarded by `isFetching`, so it never starts during a refresh), `useDeleteTask()` (returns an outcome: `deleted`, `already-deleted`, `failed`), `useTask(id)` (suspense read of `getById`), `useCreateTask()` / `useUpdateTask(id)` (return a `SaveTaskResult`; toast and navigate on success) |
| `components/`         | `TaskList`, `TaskCard`, `TaskStatusPill`, `DeleteTaskButton`, `LoadMore` (IntersectionObserver sentinel, status, Load more / Try again), `TaskListSkeleton`, `NewTaskLink`, `TasksPageHeader`, `TaskForm`, `CreateTaskForm`, `EditTaskForm`                                                                                                                                                           |

### Mutation hooks (`useDeleteTask` is the reference)

- `useMutation(trpc.task.x.mutationOptions({ onSuccess, onError }))`. Refresh with `queryClient.invalidateQueries(trpc.task.list.pathFilter())` **inside** `onSuccess`, and return its promise: the mutation stays pending until the list is fresh, so the spinner covers the whole action.
- The hook's action returns an outcome the component can branch on (close the dialog or keep it open). The component never inspects tRPC errors.
- Toasts (`sonner`) are called in the hook, never in components. Expected messages come from `getErrorMessage(error, fallback)` and `hasErrorCode(error, code)` in `src/lib/get-error-message.ts`: server messages for expected codes, a generic message for `INTERNAL_SERVER_ERROR` and network failures.
- Navigation after a mutation (`router.push` from `next/navigation`) also happens in the hook, after the toast.

Client code imports constants and the `TaskStatus` type from `@/shared/task-constants`, never from `@/shared/schemas/task.schema` (that pulls Zod into the bundle). Only form code imports the schema, because it validates with it.

## Server vs client components

- Server Components by default. Add `'use client'` only to the smallest component that needs state, effects or event handlers.
- Pages (`app/**/page.tsx`) stay thin: fetch/prefetch and compose feature components.

## Primitives (`components/ui`) and layout (`components/layout`)

- Available now: `Button` + `ButtonLink` (shared `buttonClasses()`), `IconButton` + `IconButtonLink` (shared `iconButtonClasses()`, required `label`, tones `default`/`danger`), `Card` (`as` div/article/section), `StatusPill` (`tone`), `Alert` (error, `role="alert"`), `ConfirmDialog` (native `<dialog>`), `Skeleton` (decorative, `motion-safe` pulse), `LocalDateTime` (UTC in the server HTML, local time after hydration, through `useHydrated()` from `src/lib/use-hydrated.ts`), `Spinner`, `EmptyState`, `Input` (shared `fieldControlClasses`), `Textarea` (grows with `field-sizing-content`, 4 to ~10 rows), `FormField` (render prop: `{(field) => <Input {...field} />}` passes `id`, `aria-invalid`, `aria-describedby`; optional `count`), `SegmentedControl` (native radios; the rest props, such as `register()`'s, are spread onto every radio); layout `AppHeader`, `PageContainer`, `PageHeader`. Every primitive in the `ui-ux.md` inventory now exists. `ConfirmDialog` does not accept `ref`: it owns `showModal()`/`close()`, and an outside ref could desync the `open` prop.
- Use `ButtonLink` for navigation that looks like a button (it renders `next/link`); `Button` for actions. `Button` defaults to `type="button"`.
- Presentational only: no data fetching, no business rules, no feature imports.
- Typed props that extend the native element props; spread the rest onto the element; accept `ref` as a prop (React 19).
- Variants through a typed map plus `cn()` (`clsx` + `tailwind-merge`). The consumer's `className` always merges last.
- Accessible by default: visible focus, `disabled` and `aria-busy` while loading, icon-only buttons have `aria-label`.

## Feature components

- Compose primitives and hooks. Keep data logic out of JSX.
- Every async view handles loading, empty, error and success.
- One `TaskForm` serves create and edit through `defaultValues` and `onSubmit` props.

## Forms

- react-hook-form with `zodResolver(schema, undefined, { raw: true })` and the shared schema from `@/shared/schemas`. `raw` submits the values as typed; the server applies the schema's transforms (the parsed output, such as `description: null`, is not always a valid input). Validation mode `onTouched`.
- `FormField` connects `label`, input `id`, error text, `aria-invalid` and `aria-describedby`. It always reserves the message line, so a blur error never moves the controls below it (a moving submit button loses the click).
- Pass `defaultValue` / `defaultChecked` to inputs as well as `defaultValues` to `useForm`, so SSR HTML shows the values.
- `TaskForm` renders the status only with `showStatus` (the edit page). `useCreateTask` picks `title` and `description` explicitly: a `status` key would make `task.create` fail.
- Submit is never disabled for validation; on invalid submit, react-hook-form focuses the first invalid field. Submit is disabled with a spinner only while the request is in flight, and stays disabled after success (`isSubmitting || isSubmitSuccessful`) until the page changes.
- The form's `onSubmit` returns a `SaveTaskResult`. Backend validation errors are mapped to fields with `setError`; other errors become a `root` error shown as an inline `Alert` at the top of the form (see `ui-ux.md`). The resolver replaces all errors on the next submit, which clears the alert.
- Reference: `src/features/tasks/components/task-form.tsx`; flow in `docs/architecture/frontend.md#forms`; step-by-step guide in `docs/frontend/forms.md`. Keep `docs/frontend/components.md` (inventory) and `docs/frontend/forms.md` in sync when components or the form change.

## Styling and UX

Visual and interaction rules (layout, spacing, type, colors, forms UX, feedback copy, states, accessibility, motion) live in `ui-ux.md`. Follow it for every screen and component. In short: semantic color tokens only (no hex or raw palette colors), 44 px targets, mobile first, motion last and disabled under `prefers-reduced-motion`.

## Security

- No `dangerouslySetInnerHTML`.
- No secrets in client code or `NEXT_PUBLIC_*` variables.
- Client code imports from `@/server/**` only as `import type`.
- A nonce-based CSP is active (`src/middleware.ts`). No inline `<script>`; no scripts, fonts, images or API calls from other origins. Fonts come from `next/font` (self-hosted). If a third-party origin is ever needed, change `src/server/security/content-security-policy.ts` and its tests in the same change.
- Every page renders per request (`dynamic = "force-dynamic"` in the root layout), because a prerendered page would carry no nonce. Do not add `generateStaticParams` or static exports.
