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

## Server vs client components

- Server Components by default. Add `'use client'` only to the smallest component that needs state, effects or event handlers.
- Pages (`app/**/page.tsx`) stay thin: fetch/prefetch and compose feature components.

## Primitives (`components/ui`)

- Presentational only: no data fetching, no business rules, no feature imports.
- Typed props that extend the native element props; spread the rest onto the element; accept `ref` as a prop (React 19).
- Variants through a typed map plus `cn()` (`clsx` + `tailwind-merge`). The consumer's `className` always merges last.
- Accessible by default: visible focus, `disabled` and `aria-busy` while loading, icon-only buttons have `aria-label`.

## Feature components

- Compose primitives and hooks. Keep data logic out of JSX.
- Every async view handles loading, empty, error and success.
- One `TaskForm` serves create and edit through `defaultValues` and `onSubmit` props.

## Forms

- react-hook-form with `zodResolver` and the shared schema from `@/shared/schemas`. Validation mode `onTouched`.
- `FormField` connects `label`, input `id`, error text, `aria-invalid` and `aria-describedby`.
- Submit is disabled with a spinner while submitting.
- Backend validation errors are mapped to fields with `setError`; other errors go to a toast.

## Styling and colors

- Only semantic tokens from `@theme` in `globals.css` (`bg-surface`, `bg-primary`, `text-primary-foreground`, `bg-accent`, `ring-accent-strong`, `bg-danger`, `status-*`). **No hex values or raw Tailwind palette colors in components.**
- 60/30/10: Vintage Mint `#e6ebda` (surface, 60%), Placid Blue `#2e5fa8` (primary, 30%), Punk Pink `#ff2d87` (accent, 10%). White for raised surfaces (cards, form panel).
- Pink is never placed on blue. Text or buttons with white text on pink use the darker accent shade (`accent-strong`), because white on `#ff2d87` is only 3.5:1.
- Delete uses the danger color (red), outline style, an icon and a confirmation. It is never pink.
- Status pills: light background, dark text, always with a text label.
- Mobile first. Check 360, 768 and 1280 px. Touch targets at least 44 px.
- Motion is short and disabled under `prefers-reduced-motion`.

## Security

- No `dangerouslySetInnerHTML`.
- No secrets in client code or `NEXT_PUBLIC_*` variables.
- Client code imports from `@/server/**` only as `import type`.
- A nonce-based CSP is active (`src/middleware.ts`). No inline `<script>`; no scripts, fonts, images or API calls from other origins. Fonts come from `next/font` (self-hosted). If a third-party origin is ever needed, change `src/server/security/content-security-policy.ts` and its tests in the same change.
- Every page renders per request (`dynamic = "force-dynamic"` in the root layout), because a prerendered page would carry no nonce. Do not add `generateStaticParams` or static exports.
