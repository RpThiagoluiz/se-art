# ADR-0020: Component tests with Testing Library and jsdom

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

[ADR-0005](./0005-vitest.md) chose Vitest with a Node environment and left component tests for when the UI arrived. Components need a DOM, user interactions and accessibility-oriented queries. Backend tests must keep running in Node.

## Options considered

| Option                           | Pros                                                                                              | Cons                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Testing Library + jsdom          | tests what users see (roles, labels); de facto standard; `user-event` simulates real interactions | jsdom lacks some browser APIs (for example `<dialog>.showModal()`) |
| happy-dom                        | faster                                                                                            | less complete; more gaps to work around                            |
| Vitest browser mode (Playwright) | real browser                                                                                      | heavier setup and CI cost; closer to E2E, which is out of scope    |

## Decision

`@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`, `@testing-library/jest-dom` and `jsdom`.

`vitest.config.mts` has two projects, chosen by file extension:

| Project | Files               | Environment                                                                   |
| ------- | ------------------- | ----------------------------------------------------------------------------- |
| `node`  | `src/**/*.test.ts`  | Node                                                                          |
| `dom`   | `src/**/*.test.tsx` | jsdom, setup `test/setup-dom.ts` (jest-dom matchers, cleanup after each test) |

The config sets `oxc.jsx.runtime: "automatic"`. `tsconfig.json` keeps `jsx: "preserve"` because Next.js compiles JSX itself, and Vitest would otherwise refuse to parse JSX.

## Consequences

- Component tests query by role and label and use `userEvent`, so they double as basic accessibility checks.
- APIs jsdom does not implement are stubbed in the test that needs them, with a comment.
- A deliberately broken `Button` (no default `type="button"`, loading not disabling) made its tests fail.
