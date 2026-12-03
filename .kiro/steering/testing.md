---
inclusion: fileMatch
fileMatchPattern:
  ["**/*.test.ts", "**/*.test.tsx", "vitest.config.*", "vitest.setup.*"]
---

# Testing

## Tools

Vitest for everything. Testing Library + jsdom for components. No E2E in this project.

## What to test

| Target             | Focus                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Shared schemas     | required title, trimming, max lengths, status enum                                                                             |
| Service            | business rules with a fresh in-memory repository per test: create, update, delete, not found, ordering, cursor pagination      |
| Router             | through `createCaller` with a test context: input validation and **error codes** (`BAD_REQUEST`, `NOT_FOUND`)                  |
| Feature components | user-visible behavior: the form blocks submit without a title and shows the message; the delete button shows the pending state |
| Primitives         | only behavior that is not trivial (for example, `FormField` wiring `aria-*`)                                                   |

Do not test framework behavior or implementation details (internal state, CSS classes).

## Style

- Arrange, act, assert. One behavior per test.
- Test names describe behavior: `it('rejects a task without a title')`.
- Query by role and label (`getByRole`, `getByLabelText`), not by test id, unless there is no accessible alternative.
- Use `userEvent`, not `fireEvent`.
- No shared mutable state between tests; build fixtures with small factory functions.
- Colocate tests next to the file under test: `<file>.test.ts(x)`.
