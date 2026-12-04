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

## What to test

| Target             | Focus                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Shared schemas     | required title, trimming, max lengths, status enum, strict keys                                                                 |
| Service            | business rules with a fresh in-memory repository per test: create, update, delete, not found, ordering, cursor pagination       |
| Router             | through `createTestCaller()` (`src/server/trpc/test-utils.ts`): input validation and **error codes**                            |
| Route handler      | real `Request` objects against `GET`/`POST` from `route.ts`: status codes, superjson, error shape, 405, 429, production masking |
| Feature components | user-visible behavior: the form blocks submit without a title and shows the message; the delete button shows the pending state  |
| Primitives         | only behavior that is not trivial (for example, `FormField` wiring `aria-*`)                                                    |

Do not test framework behavior or implementation details (internal state, CSS classes).

## Isolation

- `createTestCaller({ repository?, rateLimiter?, clientKey? })` gives each test its own store and limiter.
- Tests that import modules holding process state (`task.module.ts`, `context.ts`, `route.ts`) import them dynamically, and in `afterEach` they delete `globalThis.__taskRepository` / `__mutationRateLimiter`, call `vi.unstubAllEnvs()` and `vi.resetModules()`.
- Behavior that depends on `NODE_ENV` or other env vars: `vi.stubEnv(...)` **before** the dynamic import, because values are read at module load.
- Tests that use the real store (`route.ts`, `task.module.ts`) stub `SEED_TASKS` explicitly and call `vi.resetModules()` in `beforeEach`, so a developer's shell (for example `SEED_TASKS=true` exported for Docker) cannot change the results.
- `server-only` is aliased to `test/server-only.stub.ts` in `vitest.config.mts`.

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
