# ADR-0018: Design tokens and UI primitives with Tailwind

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

The UI/UX guide (`.kiro/steering/ui-ux.md`) fixes a 60/30/10 palette, spacing and type scales, 44 px targets and WCAG AA contrast. Components must be reusable and consistent, without a component library. Nothing should stop a raw color like `bg-red-500` from slipping into a component unless the tooling prevents it.

## Options considered

Components:

| Option                          | Pros                                                                     | Cons                                                                        |
| ------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Component library (MUI, Chakra) | complete                                                                 | heavy; its own design language; fights the palette and the CSP              |
| shadcn/ui                       | good defaults                                                            | generated code to own; Radix dependencies for what native HTML already does |
| Own primitives on Tailwind v4   | small; exactly the approved design; native elements (`<dialog>`, radios) | written and tested here                                                     |

Helpers:

| Need                                     | Choice                      | Why                                                                          |
| ---------------------------------------- | --------------------------- | ---------------------------------------------------------------------------- |
| Conditional classes                      | `clsx`                      | tiny, standard                                                               |
| Consumer `className` overriding defaults | `tailwind-merge`            | resolves conflicts (`px-4` + `px-2` → `px-2`), so `className` can merge last |
| Icons                                    | `lucide-react`              | tree-shaken inline SVG (no font or CDN, CSP-safe), consistent stroke style   |
| Variants                                 | a typed object map + `cn()` | no extra library (such as `cva`) for five variants and two sizes             |

## Decision

- **Tokens** in `src/app/globals.css` `@theme`. The default palette is removed (`--color-*: initial`), so only semantic tokens exist: `surface`, `surface-raised`, `surface-hover`, `foreground`, `muted`, `border`, `input`, `primary(-hover/-foreground)`, `accent`, `accent-strong`, `accent-hover`, `accent-foreground`, `danger(-strong/-soft/-foreground)`, `warning`, `status-<name>` and `status-<name>-soft`.
- Measured contrast (WCAG): foreground 14.7:1 on white; muted 6.2:1 on mint; white on primary 6.3:1; white on `accent-strong` 5.2:1 (plain accent is only 3.5:1, so it is used for indicators, not text); input borders 3.6:1; status pills above 6:1.
- **`cn()`** in `src/lib/cn.ts` (`clsx` + `tailwind-merge`).
- **Primitives** in `src/components/ui/`, **layout** pieces in `src/components/layout/`. Each primitive extends the native element's props, spreads the rest, accepts `ref` as a prop (React 19) and merges `className` last.
- Primitives are added in the step that first uses them, not all up front. This step adds `Button`/`ButtonLink`, `Spinner`, `EmptyState`, `AppHeader`, `PageContainer`, `PageHeader`.
- Focus is drawn with `outline` (`focus-visible`), which stays visible in Windows forced-colors mode. Transitions and the spinner only run under `motion-safe`.

## Consequences

- A raw palette class generates no CSS, so a wrong color is visible immediately instead of silently diverging from the design.
- Changing the brand means changing `globals.css` only.
- Verified in a headless browser at 1280 and 360 px: mint page, blue top bar, Geist font, 404 screen; no CSP violations.
