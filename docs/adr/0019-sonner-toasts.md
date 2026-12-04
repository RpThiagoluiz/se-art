# ADR-0019: sonner for toasts

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

Deleting, creating and saving tasks must give visible success or error feedback. Toasts report results of actions; they must be announced to screen readers, stack sensibly, be dismissible and work on mobile.

## Options considered

| Option              | Pros                                                                                                                           | Cons                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Own toast component | no dependency                                                                                                                  | queueing, timers, swipe-to-dismiss, focus and `aria-live` are easy to get wrong |
| `react-hot-toast`   | small, popular                                                                                                                 | fewer layout options on mobile                                                  |
| `sonner`            | small, no dependencies; `aria-live` region; stacking and swipe; full width at the bottom on small screens; works with React 19 | injects its own `<style>` at run time                                           |

## Decision

`sonner`. One `<Toaster>` in `src/app/providers.tsx`: `position="bottom-right"` (below 600 px sonner spans the bottom edge, which gives the bottom-center placement the UI guide asks for), light theme, close button, app font. Feature hooks call `toast.success` / `toast.error`; components do not.

## Consequences

- sonner's injected `<style>` is allowed by the CSP (`style-src 'unsafe-inline'`, [ADR-0014](./0014-security-headers-and-csp.md)). Verified in a production build: the toast rendered with no CSP violation.
- Toast colors come from sonner's light theme (white surface, dark text), which fits the palette; per-type colors can be set through `toastOptions.classNames` if needed.
