# Component guide

How the UI is split, what each component is for, and the rules for writing a new one. Visual rules (spacing, type, colors, states, copy) are in [`.kiro/steering/ui-ux.md`](../../.kiro/steering/ui-ux.md); decisions in [ADR-0018](../adr/0018-design-tokens-and-ui-primitives.md).

## Layers

| Layer      | Folder                           | Knows about                          | Example                                    |
| ---------- | -------------------------------- | ------------------------------------ | ------------------------------------------ |
| Primitives | `src/components/ui/`             | props only                           | `Button`, `Input`, `ConfirmDialog`         |
| Layout     | `src/components/layout/`         | props only                           | `PageHeader`, `PageContainer`              |
| Feature    | `src/features/tasks/components/` | primitives, feature hooks, types     | `TaskCard`, `DeleteTaskButton`, `TaskForm` |
| Hooks      | `src/features/tasks/hooks/`      | tRPC, TanStack Query, toasts, router | `useTaskList`, `useDeleteTask`             |

Data flows down: a page fetches on the server, a feature component calls a hook, and primitives get plain props. ESLint (`eslint.config.mjs`) fails the build when a primitive imports a feature or tRPC, or when a feature component imports tRPC.

## Rules for primitives and layout

1. **Presentational.** No data fetching, no business rules, no imports from `@/features`, `@/trpc` or `@/server`.
2. **Native props.** Props extend the element's own props (`ComponentProps<"button">`), and the rest is spread onto it, so `aria-*`, `data-*`, handlers and `ref` (React 19) work without extra code.
3. **Variants through a typed map** and `cn()` (`clsx` + `tailwind-merge`). The caller's `className` is merged last, so it always wins.
4. **Semantic tokens only.** Colors come from `@theme` in `src/app/globals.css` (`bg-primary`, `text-muted`, `border-input`…). The default Tailwind palette is removed, so `bg-red-500` produces no CSS.
5. **Accessible by default.** Visible `focus-visible` outline (`outline-accent-strong`), 44 px targets, `aria-label` on icon-only buttons, `aria-busy` and `disabled` while loading.
6. **Motion behind `motion-safe:`.** Nothing animates under `prefers-reduced-motion: reduce`.
7. **Server-compatible unless they need state.** Only components with state, effects or browser APIs start with `"use client"` (`ConfirmDialog`, `LocalDateTime`).

The pattern, from `src/components/ui/button.tsx`:

```tsx
const variantClasses = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary:
    "border border-input bg-surface-raised text-foreground hover:bg-surface-hover",
  // …
} as const;

export interface ButtonProps
  extends ComponentProps<"button">, Omit<ButtonStyleOptions, "className"> {
  isLoading?: boolean;
}

export function Button({
  variant,
  size,
  isLoading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {isLoading && <Spinner />}
      {children}
    </button>
  );
}
```

`Button` defaults to `type="button"`, so a button inside a form never submits it by accident.

## Inventory

### Primitives (`src/components/ui/`)

| Component                       | Use for                                        | Notes                                                                                                                                   |
| ------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                        | actions                                        | variants `primary`, `accent`, `secondary`, `ghost`, `danger`; sizes `md` (44 px), `sm` (36 px); `isLoading`                             |
| `ButtonLink`                    | navigation that looks like a button            | renders `next/link`; same classes as `Button` through `buttonClasses()`                                                                 |
| `IconButton` / `IconButtonLink` | icon-only actions and links                    | required `label` (becomes `aria-label` and `title`); tones `default`, `danger`; 44 × 44 px                                              |
| `Card`                          | white raised surface                           | `as="div" \| "article" \| "section"`                                                                                                    |
| `StatusPill`                    | a short status label                           | tones `pending`, `in-progress`, `completed`; a dot and text, never color alone                                                          |
| `Alert`                         | an error the user must read or fix             | `role="alert"`, icon + text                                                                                                             |
| `ConfirmDialog`                 | confirming a destructive action                | native `<dialog>` with `showModal()`: focus trap, Escape and backdrop come from the browser; inline `error`; `isPending` blocks closing |
| `EmptyState`                    | empty list, "Page not found"                   | icon, title, description, optional action; `headingLevel` 1 or 2                                                                        |
| `Skeleton`                      | placeholder while loading                      | decorative (`aria-hidden`), pulses only with motion allowed                                                                             |
| `Spinner`                       | progress inside a button                       | decorative; the button carries `aria-busy`                                                                                              |
| `LocalDateTime`                 | a date and time                                | `<time dateTime>`; UTC in the server HTML, the browser's local time after hydration                                                     |
| `Input`                         | single-line text                               | `h-11`, `text-base` (iOS does not zoom); invalid style from `aria-invalid`                                                              |
| `Textarea`                      | multi-line text                                | grows from 4 to about 10 rows (`field-sizing-content`), then scrolls                                                                    |
| `FormField`                     | label, control, error and counter of one field | render prop that passes `id`, `aria-invalid` and `aria-describedby` to the control; see the [form guide](./forms.md)                    |
| `SegmentedControl`              | one choice among a few visible options         | native radios in a `fieldset` + `legend`; arrow keys work; the rest props (for example `register()`'s) go to every radio                |

### Layout (`src/components/layout/`)

| Component       | Use for                                                                            |
| --------------- | ---------------------------------------------------------------------------------- |
| `AppHeader`     | the blue top bar with the brand link; rendered once in the root layout             |
| `PageContainer` | page padding and width: `width="list"` (`max-w-3xl`) or `"form"` (`max-w-xl`)      |
| `PageHeader`    | `h1`, one-line `description`, primary `actions` on the right, optional `back` link |

### Task feature (`src/features/tasks/components/`)

| Component          | Does                                                                                                        | Hook                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------- |
| `TaskList`         | cards of every loaded page, empty state, skeletons and `LoadMore`; moves focus to a neighbor after a delete | `useTaskList`              |
| `TaskCard`         | title (links to edit), status, description, date, edit and delete actions; fades in when added after load   | —                          |
| `TaskStatusPill`   | maps a `TaskStatus` to a `StatusPill` tone and label                                                        | —                          |
| `DeleteTaskButton` | trash button + `ConfirmDialog`; closes or keeps the dialog open by the hook's outcome                       | `useDeleteTask`            |
| `LoadMore`         | `IntersectionObserver` sentinel, "Load more" / "Try again" buttons, end message                             | —                          |
| `TaskListSkeleton` | skeleton cards with the real card's size                                                                    | —                          |
| `NewTaskLink`      | the pink "New task" call to action                                                                          | —                          |
| `TasksPageHeader`  | the list's `PageHeader` with `NewTaskLink`                                                                  | —                          |
| `TaskForm`         | the shared create/edit form                                                                                 | — (gets `onSubmit`)        |
| `CreateTaskForm`   | `TaskForm` + `useCreateTask`                                                                                | `useCreateTask`            |
| `EditTaskForm`     | `TaskForm` filled from `useTask(id)` + `useUpdateTask(id)`                                                  | `useTask`, `useUpdateTask` |

## Feature components and hooks

A feature component never sees tRPC. The hook does the call, the cache refresh, the toast and the navigation, and returns something the component can branch on:

```tsx
// DeleteTaskButton
const { deleteTask, isPending, errorMessage, reset } = useDeleteTask();

async function confirmDelete() {
  const outcome = await deleteTask(task.id); // "deleted" | "already-deleted" | "failed"
  if (outcome !== "failed") setOpen(false);
}
```

| Hook                | Returns                                                                            |
| ------------------- | ---------------------------------------------------------------------------------- |
| `useTaskList()`     | `tasks`, `loadedPages`, `hasMore`, `isLoadingMore`, `loadMoreFailed`, `loadMore()` |
| `useDeleteTask()`   | `deleteTask(id)` → outcome, `isPending`, `errorMessage`, `reset()`                 |
| `useTask(id)`       | the task (suspense query, already in the cache after server rendering)             |
| `useCreateTask()`   | `createTask(values)` → `SaveTaskResult`                                            |
| `useUpdateTask(id)` | `updateTask(values)` → `SaveTaskResult`                                            |

Error copy comes from `getErrorMessage(error, fallback)` in `src/lib/get-error-message.ts`: the server's message for expected codes, a generic one for internal and network failures.

## Adding a component

1. **Pick the layer.** No data and reusable → `components/ui` (or `layout` for page chrome). Uses a hook or a task type → `features/tasks/components`.
2. **Start from a similar component** and keep its shape: native props, typed variant map, `cn()` with `className` last.
3. **Use tokens** from `globals.css`. A new color or animation becomes a token there first.
4. **Check the states**: hover, `focus-visible`, disabled, loading, invalid where it applies; 44 px targets.
5. **Check accessibility**: a visible label or `aria-label`, no meaning in color alone, keyboard reachable.
6. **Test behavior, not classes.** Primitives get a test only when their behavior is not obvious (`FormField` wiring `aria-*`, `Button` not submitting). Feature components are tested with their hook mocked; hooks are tested end to end with `createTRPCTestWrapper()` ([testing rules](../../.kiro/steering/testing.md)).
7. **Add it to this guide.**
