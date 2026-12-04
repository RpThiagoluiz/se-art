# Architecture Decision Records

An ADR records one decision: the context, the options considered, what was chosen and what it costs. ADRs are short and immutable. When a decision changes, a new ADR supersedes the old one, and the old one is marked `Superseded by ADR-XXXX`.

## Rules

- Every new dependency ships with an ADR in the same change.
- Use [`template.md`](./template.md). File name: `NNNN-kebab-case-title.md`, numbered in order.
- Add the ADR to the index below.

## Index

| ADR                                                        | Title                                          | Status   |
| ---------------------------------------------------------- | ---------------------------------------------- | -------- |
| [0001](./0001-record-architecture-decisions.md)            | Record architecture decisions                  | Accepted |
| [0002](./0002-override-postcss-in-next-15.md)              | Override Next.js 15's nested postcss           | Accepted |
| [0003](./0003-formatting-and-lint-security.md)             | Prettier and ESLint security plugins           | Accepted |
| [0004](./0004-commit-hooks-and-conventional-commits.md)    | Commit hooks and Conventional Commits          | Accepted |
| [0005](./0005-vitest.md)                                   | Vitest as the test runner                      | Accepted |
| [0006](./0006-english-names-for-the-task-model.md)         | English names for the task model               | Accepted |
| [0007](./0007-zod-as-the-single-validation-source.md)      | Zod as the single validation source            | Accepted |
| [0008](./0008-in-memory-repository-behind-an-interface.md) | In-memory repository behind an interface       | Accepted |
| [0009](./0009-cursor-pagination.md)                        | Cursor pagination for the task list            | Accepted |
| [0010](./0010-trpc-api-layer.md)                           | tRPC as the API layer                          | Accepted |
| [0011](./0011-superjson.md)                                | superjson as the tRPC transformer              | Accepted |
| [0012](./0012-rate-limit-mutations.md)                     | In-memory rate limit for mutations             | Accepted |
| [0013](./0013-health-endpoint.md)                          | Health endpoint                                | Accepted |
| [0014](./0014-security-headers-and-csp.md)                 | Security headers and a nonce-based CSP         | Accepted |
| [0015](./0015-docker-image-and-compose.md)                 | Docker image and Docker Compose                | Accepted |
| [0016](./0016-ci-pipeline.md)                              | CI pipeline                                    | Accepted |
| [0017](./0017-trpc-client-with-tanstack-query.md)          | tRPC client with TanStack Query                | Accepted |
| [0018](./0018-design-tokens-and-ui-primitives.md)          | Design tokens and UI primitives with Tailwind  | Accepted |
| [0019](./0019-sonner-toasts.md)                            | sonner for toasts                              | Accepted |
| [0020](./0020-component-tests.md)                          | Component tests with Testing Library and jsdom | Accepted |
| [0021](./0021-react-hook-form.md)                          | react-hook-form with the Zod resolver          | Accepted |
