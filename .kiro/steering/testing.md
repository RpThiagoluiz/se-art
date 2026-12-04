---
inclusion: fileMatch
fileMatchPattern:
  [
    "**/*.test.ts",
    "**/*.test.tsx",
    "**/test-utils.ts",
    "**/*.test-utils.ts",
    "vitest.config.*",
    "test/**",
  ]
---

# Testing

## Tools

Vitest for everything. Testing Library + jsdom for components. No E2E in this project.

Two Vitest projects in `vitest.config.mts`, picked by **file extension**:

| Extension    | Project | Environment                                                                      |
| ------------ | ------- | -------------------------------------------------------------------------------- |
| `*.test.ts`  | `node`  | Node: server, shared code, route handlers, middleware                            |
| `*.test.tsx` | `dom`   | jsdom, with `test/setup-dom.ts` (jest-dom matchers, `cleanup()` after each test) |

On Windows, run Vitest from a path with an uppercase drive letter (`C:\...`): with `c:\...` it loads itself twice and every file fails with "failed to find the current suite". The Kiro Stop hook normalizes this itself.

A component test must be `.tsx`, or it runs without a DOM. JSX is compiled with React's automatic runtime (`oxc.jsx` in the config), because `tsconfig.json` keeps `jsx: "preserve"` for Next.js. jsdom has no `HTMLDialogElement.showModal()`/`close()`; `test/setup-dom.ts` stubs them (sets/removes `open`, fires `close`). Real dialog behavior (focus, Escape, backdrop) is checked in a browser. jsdom has no `IntersectionObserver` either: `test/setup-dom.ts` installs one that never fires; a test that needs to trigger it replaces it with `vi.stubGlobal("IntersectionObserver", …)` and calls the captured callback (see `load-more.test.tsx`). To keep a request in flight, give the test repository a gate (`Promise.withResolvers()`, see `use-task-list.test.tsx`).

## What to test

| Target             | Focus                                                                                                                                                                                                                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared schemas     | required title, trimming, max lengths, status enum, strict keys                                                                                                                                                                                                                                      |
| Service            | business rules with a fresh in-memory repository per test: create, update, delete, not found, ordering, cursor pagination                                                                                                                                                                            |
| Router             | through `createTestCaller()` (`src/server/trpc/test-utils.ts`): input validation and **error codes**                                                                                                                                                                                                 |
| Route handler      | real `Request` objects against `GET`/`POST` from `route.ts`: status codes, superjson, error shape, 405, 429, production masking                                                                                                                                                                      |
| Feature components | user-visible behavior with the feature hook mocked (`vi.mock("../hooks/use-x")`): the form blocks submit without a title; the delete dialog opens, closes, shows errors and the pending state                                                                                                        |
| Feature hooks      | end to end with `createTRPCTestWrapper()` (`src/trpc/test-utils.tsx`): real router through `localLink`, isolated store; assert cache refresh, outcomes, toasts (`vi.mock("sonner")`) and navigation (`vi.mock("next/navigation")` with a hoisted `router.push` mock, see `use-create-task.test.tsx`) |
| Primitives         | only behavior that is not trivial (for example, `FormField` wiring `aria-*`)                                                                                                                                                                                                                         |

Do not test framework behavior or implementation details (internal state, CSS classes).

## Isolation

- `createTestCaller({ repository?, rateLimiter?, clientKey? })` gives each test its own store and limiter.
- Tests that import modules holding process state (`task.module.ts`, `context.ts`, `route.ts`) import them dynamically, and in `afterEach` they delete `globalThis.__taskRepository` / `__mutationRateLimiter`, call `vi.unstubAllEnvs()` and `vi.resetModules()`.
- Behavior that depends on `NODE_ENV` or other env vars: `vi.stubEnv(...)` **before** the dynamic import, because values are read at module load.
- Tests that use the real store (`route.ts`, `task.module.ts`) stub `SEED_TASKS` explicitly and call `vi.resetModules()` in `beforeEach`, so a developer's shell (for example `SEED_TASKS=true` exported for Docker) cannot change the results.
- `server-only` is aliased to `test/server-only.stub.ts` in `vitest.config.mts`.
- `createTRPCTestWrapper({ repository?, rateLimiter? })` returns a `Wrapper` (QueryClient, tRPC provider, `Suspense`) for `renderHook`/`render`. Each call has its own store and cache. A failing limiter is `{ consume: () => ({ allowed: false, retryAfterMs: 30_000 }) }`.
- TanStack Query notifies components in a later tick, so assert on rendered state after a mutation with `await waitFor(...)`, not right after `act`.
- Layer import rules (`eslint.config.mjs`) do not apply to `*.test.ts(x)`: tests may wire real server modules together.

## Style

- Arrange, act, assert. One behavior per test.
- Test names describe behavior: `it('rejects a task without a title')`.
- Assert error **codes** (`toMatchObject({ code: "NOT_FOUND" })`), not just that something throws.
- Use `// @ts-expect-error` with a reason when a test sends input the types forbid, to check the runtime guard.
- Query by role and label (`getByRole`, `getByLabelText`), not by test id, unless there is no accessible alternative.
- Use `userEvent`, not `fireEvent`.
- No shared mutable state between tests; build fixtures with small factory functions (`makeTask`, `makeTickingClock`).
- Colocate tests next to the file under test: `<file>.test.ts(x)`.
- A new rule is not tested until a deliberately broken implementation makes the test fail.
