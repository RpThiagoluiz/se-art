---
inclusion: fileMatch
fileMatchPattern:
  [
    "src/app/**/*.tsx",
    "src/features/**/*.tsx",
    "src/components/**/*.tsx",
    "src/app/globals.css",
  ]
---

# UI and UX

Visual and interaction rules for every screen. Code architecture (data access, hooks, primitives' API) is in `frontend-components.md`. Based on Apple's Human Interface Guidelines (Accessibility, Motion) and WCAG 2.2 AA.

The statement asks for a simple layout. Aim for calm, consistent and accessible, not elaborate. No UI libraries: Tailwind v4, `lucide-react` icons, `sonner` toasts, native HTML elements.

## Principles

1. **Content first.** Tasks are the content; chrome stays quiet.
2. **One primary action per screen.** List: "New task". Form: "Create task" or "Save changes".
3. **Every async view has four states**: loading, empty, error, success.
4. **Never rely on color alone.** Status pills have text; errors have text and an icon.
5. **Interactive targets are at least 44×44 px.**
6. **Motion is optional, brief and never blocks input.** Added after the screens work.
7. **Use the tokens below.** No one-off spacing, sizes or colors.

## Layout and navigation

- **Top bar only, no sidebar** (one section: Tasks). `h-14`, `bg-primary`, white text, sticky, `z-10`. Brand on the left links to `/tasks`. Nothing else in it.
- The page's primary action lives in the **page header**, not in the top bar.
- Page padding: `px-4 sm:px-6 lg:px-8`, `py-6 sm:py-8`. Content column centered: list `max-w-3xl`, form `max-w-xl`.
- Page header: `h1` + one-line subtitle on the left, primary action on the right; optional "← Tasks" back link above the title.

```
┌────────────────────────────────────────────────────┐
│ ◼ Task Manager                          (primary)  │  top bar
└────────────────────────────────────────────────────┘
          page header: title · subtitle · action        (surface)
          content
```

## Routes and screens

| Route              | Screen                                                              |
| ------------------ | ------------------------------------------------------------------- |
| `/`                | redirect to `/tasks`                                                |
| `/tasks`           | task list: SSR first page, client infinite scroll                   |
| `/tasks/new`       | create form (a page, not a modal)                                   |
| `/tasks/[id]/edit` | edit form; SSR loads the task; unknown or invalid id → `notFound()` |
| unknown path       | `not-found.tsx`: "Page not found"                                   |
| unexpected failure | `error.tsx`: "Something went wrong" with "Try again"                |

Unknown routes and missing tasks are **404**, never 403: there is no authentication, so nothing is "forbidden".

## Task list (`/tasks`)

- **One column on every screen size** (`flex flex-col gap-3`). No grid.
- **Card**: `surface-raised`, `rounded-xl`, `border`, `shadow-sm`, `p-4 sm:p-5`, internal `gap-2`.
  - Row 1: title (`text-base font-medium`, `line-clamp-2`) and `TaskStatusPill` (`shrink-0`).
  - Row 2: description (`text-sm` muted, `line-clamp-2`), omitted when `null`.
  - Row 3: creation date and time (`text-xs` muted, `<time dateTime>`, US format "Dec 4, 2026, 3:45 PM") and actions on the right.
- **Actions always visible** (touch has no hover): Edit (link, pencil) and Delete (button, trash), both icon buttons with `aria-label` and a 44×44 px hit area. The title also links to the edit page.
- **Delete**: trash → `ConfirmDialog` ("Delete "{title}"? This can't be undone.", Cancel / Delete). Delete shows a spinner while pending. Success: close, toast "Task deleted", remove the card, move focus to the next card's title (the previous one if it was the last, the empty state's "New task" link if none is left). Failure: keep the dialog open with the message; `NOT_FOUND` closes it, toasts "This task was already deleted." and refreshes the list.
- **Infinite scroll**: an `IntersectionObserver` sentinel loads the next page 400 px before the end; 2 skeleton cards while loading; "You're all caught up" at the end, only once more than one page was loaded; inline "Couldn't load more tasks." + "Try again" on failure, with no automatic retry. A visible "Load more" button stays as the keyboard and screen-reader fallback.
- **Empty state**: icon, "No tasks yet", "Create your first task to get started.", button "New task".

## Create and edit forms

- One `TaskForm` for both pages. Titles "New task" / "Edit task"; submit labels "Create task" / "Save changes".
- White form card: `rounded-xl border shadow-sm p-5 sm:p-6`.
- Fields: Title (required), Description (optional). The edit page adds Status (segmented control). The create page has no status: every new task starts as `pending`.
- Success: navigate to `/tasks`, toast "Task created" or "Changes saved". Cancel and "← Tasks" go to `/tasks`.

### Field anatomy (`FormField`)

| Part                  | Rule                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Label                 | above the input, `text-sm font-medium`; only optional fields carry "(optional)" in muted text                                                                                 |
| Label → input         | `gap-1.5`                                                                                                                                                                     |
| Input → hint or error | `gap-1.5`; error is `text-sm` danger color with an icon, linked with `aria-describedby`. The line is always reserved (`min-h-5`), so an error never shifts the controls below |
| Field → field         | `gap-6`                                                                                                                                                                       |
| Last field → actions  | extra `pt-2`                                                                                                                                                                  |

### Controls

| Control    | Rules                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Text input | `h-11 rounded-lg px-3 text-base`, white, 1 px border, `focus-visible` ring. Never below 16 px text (iOS Safari zooms on focus). |
| Textarea   | at least 4 rows, grows to ~10; counter `n/1000` bottom-right, warning color from 90%                                            |
| Status     | segmented control built on native radios (`fieldset` + `legend` + `input type="radio"`), all three options visible              |
| Buttons    | `h-11 rounded-lg px-4 text-sm font-medium`; icon + label gap `2`                                                                |

Every control has default, hover, `focus-visible`, invalid (`aria-invalid` + danger border + message), disabled and submitting (read-only) states.

### Validation

- Rules come from the shared Zod schema; mode `onTouched` (errors after leaving a field, then live while fixing).
- **Never disable submit for validation.** On submit with errors: show every message and focus the first invalid field. Disable submit only while the request is in flight (spinner + "Saving…").
- Focus the title field on the create page.
- Server `BAD_REQUEST` with `fieldErrors` → messages under the fields. Any other server error → inline `Alert` at the top of the form until the next submit. `NOT_FOUND` while editing → "This task no longer exists." with a link to the list.

## Feedback copy

| Situation                 | Where                                               | Copy                                                           |
| ------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| Created / saved / deleted | success toast, ~4 s                                 | "Task created" · "Changes saved" · "Task deleted"              |
| Delete failed             | inline `Alert` in the open dialog (retry or cancel) | server message, else "Couldn't delete the task. Try again."    |
| Already deleted           | toast + refresh                                     | "This task was already deleted."                               |
| Rate limited              | inline `Alert` in the open dialog or form           | server message                                                 |
| Network failure           | toast or inline                                     | "Can't reach the server. Check your connection and try again." |
| Unknown                   | toast or inline                                     | "Something went wrong. Try again."                             |

- Toasts report results of actions; inline messages are for things the user must fix. Never both for the same error.
- Toasts: bottom-center on mobile, bottom-right from `sm`; announced through `aria-live`.
- All copy goes through one `getErrorMessage(error)` helper. Sentence case, no exclamation marks, no blame ("Couldn't…", not "You failed…").

## State matrix

| View             | Loading                                                                                                                      | Empty       | Error                      | Success                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------- | --------------------------- |
| List, first page | none: the server awaits the data, so the SSR HTML already has the cards. No `loading.tsx` (it would stream a skeleton first) | empty state | `error.tsx` + retry        | cards                       |
| List, next pages | 2 skeleton cards, `aria-busy`                                                                                                | —           | inline retry               | cards appended; end message |
| Delete           | spinner in the dialog button                                                                                                 | —           | dialog message or toast    | toast, card removed         |
| Edit page        | SSR                                                                                                                          | —           | `notFound()`               | filled form                 |
| Submit           | button spinner, fields read-only                                                                                             | —           | field errors or form alert | navigate + toast            |

Skeletons have the real card's size, so nothing jumps when data arrives.

## Tokens

### Spacing (4 px base)

Only `1` (4), `1.5` (6), `2` (8), `3` (12), `4` (16), `5` (20), `6` (24), `8` (32), `12` (48). Related things sit closer: icon↔text 8, label↔input 6, inside a card 8, between cards 12, between fields 24, between sections 32–48.

### Type

| Role                     | Classes                                 |
| ------------------------ | --------------------------------------- |
| Page title (`h1`)        | `text-2xl font-semibold tracking-tight` |
| Card title               | `text-base font-medium`                 |
| Body, inputs             | `text-base`                             |
| Labels, hints, secondary | `text-sm`                               |
| Meta                     | `text-xs` muted                         |

Font: Geist through `next/font`. Sentence case for every label, title and button.

### Shape and depth

| Element         | Radius         | Depth                  |
| --------------- | -------------- | ---------------------- |
| Card, form card | `rounded-xl`   | `border` + `shadow-sm` |
| Input, button   | `rounded-lg`   | border only            |
| Status pill     | `rounded-full` | none                   |
| Dialog          | `rounded-2xl`  | `shadow-xl` + backdrop |

### Color roles (60/30/10)

Use semantic tokens from `@theme` in `globals.css` only; never hex values or raw Tailwind palette colors in components.

| Token                                            | Value                        | Use                                       |
| ------------------------------------------------ | ---------------------------- | ----------------------------------------- |
| `surface`                                        | Vintage Mint `#e6ebda` (60%) | page background                           |
| `surface-raised`                                 | white                        | cards, form card, dialog, inputs          |
| `primary`                                        | Placid Blue `#2e5fa8` (30%)  | top bar, titles, primary buttons, links   |
| `accent`                                         | Punk Pink `#ff2d87` (10%)    | "New task" CTA, active segment            |
| `accent-strong`                                  | darker pink (~`#d6005f`)     | white text on pink, focus rings           |
| `danger`                                         | red (`#dc2626`)              | delete, field errors                      |
| `status-pending` / `-in-progress` / `-completed` | slate / amber / emerald      | pill background 100, text 800, plus a dot |
| `muted`                                          | —                            | secondary text                            |

Contrast rules (measured): white on blue 6.3:1, blue on mint 5.2:1, white on pink only 3.5:1 (use `accent-strong`), pink on blue 1.8:1 (**never**). The "New task" CTA sits on mint, never on the blue bar. Focus ring: 2 px `accent-strong`, 2 px offset; white on the blue top bar. Delete is red, never pink.

#### Token classes available in code (`src/app/globals.css`)

The default Tailwind palette is removed (`--color-*: initial`): only these colors exist. A raw class like `bg-red-500` generates no CSS.

| Group    | Classes (`bg-`, `text-`, `border-`, `outline-`, `ring-` prefixes)                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces | `surface`, `surface-raised`, `surface-hover` (hover on mint or white)                                                            |
| Text     | `foreground`, `muted`                                                                                                            |
| Lines    | `border` (decorative, also the default border color), `input` (control boundaries, 3.6:1)                                        |
| Primary  | `primary`, `primary-hover`, `primary-foreground`                                                                                 |
| Accent   | `accent` (indicators only), `accent-strong` (text, white-text backgrounds, focus), `accent-hover`, `accent-foreground`           |
| Feedback | `danger`, `danger-strong` (text on `danger-soft`, hover), `danger-soft`, `danger-foreground`, `warning` (counter near the limit) |
| Status   | `status-pending`, `status-in-progress`, `status-completed` (text and dot) with `-soft` backgrounds                               |

`Button` variants map to them: `primary` → `bg-primary`; `accent` → `bg-accent-strong` (white text needs 5.2:1); `secondary` → white with `border-input`; `ghost` → `hover:bg-surface-hover`; `danger` → `bg-danger`. Focus uses `outline` (visible in forced-colors mode), not `ring`.

## Components

| Layer      | Components                                                                                                                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout     | `AppHeader`, `PageContainer`, `PageHeader` (title, subtitle, actions, back link)                                                                                                                                                                                                                            |
| Primitives | `Button` (`primary`, `accent`, `secondary`, `ghost`, `danger`; `md` 44 px, `sm` 36 px for pointer-only spots; `isLoading`), `IconButton` (requires `aria-label`), `Input`, `Textarea`, `SegmentedControl`, `FormField`, `Card`, `StatusPill`, `Spinner`, `Skeleton`, `Alert`, `EmptyState`, `ConfirmDialog` |
| Feature    | `TaskList`, `TaskCard`, `TaskListSkeleton`, `LoadMore`, `DeleteTaskButton`, `TaskForm`, `TaskStatusPill`                                                                                                                                                                                                    |

- `EmptyState` is reused for the empty list, "Page not found" and "Task not found".
- `ConfirmDialog` uses the native `<dialog>` with `showModal()`: focus trap, Escape and backdrop come from the browser. Return focus to the trigger on close.

## Accessibility

- Landmarks `header` and `main`; one `h1` per page; a `<title>` per route: "Tasks · Task Manager", "New task · Task Manager", "Edit task · Task Manager".
- Visible labels on every input; `aria-invalid` and `aria-describedby` on invalid fields.
- Everything reachable by keyboard with visible focus.
- WCAG AA contrast: 4.5:1 text, 3:1 large text and UI parts.
- Live regions for toasts, "Loading more tasks" and "You're all caught up".

## Responsiveness

Mobile first; check 360, 768 and 1280 px.

| Element      | < 640 px                    | ≥ 640 px                    |
| ------------ | --------------------------- | --------------------------- |
| Page header  | title and button on one row | same                        |
| Card actions | visible, 44 px              | same                        |
| Form actions | full width, primary on top  | right-aligned, primary last |
| Toasts       | bottom-center               | bottom-right                |

## Dates and SSR

Dates are absolute, never relative: US format with month, day, year and hour:minute ("Dec 4, 2026, 3:45 PM", `Intl.DateTimeFormat("en-US")`). The server renders in the container's time zone. `LocalDateTime` (`src/components/ui/local-date-time.tsx`) renders `<time dateTime={iso}>` with the UTC time in the server HTML ("Dec 4, 2026, 6:45 PM UTC"), then the browser's local time right after hydration, without a mismatch. Formatting lives in `src/lib/format-date.ts`. No date library.

## Motion

CSS transitions and keyframes only. Every animation sits behind the `motion-safe:` variant, so `prefers-reduced-motion: reduce` turns it off. No motion on frequent interactions beyond the button press. Keyframes are tokens in `src/app/globals.css` (`animate-card-in`, `animate-dialog-in`, `animate-fade-in`).

| Moment       | Motion                                                   | Duration        | Where                                    |
| ------------ | -------------------------------------------------------- | --------------- | ---------------------------------------- |
| Card enters  | fade + 6 px rise, only for cards mounted after hydration | 180 ms ease-out | `TaskCard` (`useHydrated`)               |
| Dialog       | fade + scale 0.98 → 1, backdrop fade; closing is instant | 150 ms ease-out | `ConfirmDialog` (`open:`, `backdrop:`)   |
| Button press | scale 0.98 (`Button`, `ButtonLink`); 0.95 on 44 px icons | 100 ms          | `buttonClasses()`, `iconButtonClasses()` |
| Skeleton     | gentle pulse                                             | —               | `Skeleton`                               |
| Spinner      | rotation                                                 | —               | `Spinner`                                |

- The first page comes in the server HTML and does not animate: content is never held back for decoration. Cards from the next pages and from client navigations (back from a form) fade in.
- A deleted card disappears without an exit animation. A CSS exit needs the card to stay in the DOM until the animation ends, which would delay the list refresh in `useDeleteTask`.
- sonner toasts animate on their own and respect `prefers-reduced-motion`.
