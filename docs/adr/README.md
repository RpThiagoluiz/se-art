# Architecture Decision Records

An ADR records one decision: the context, the options considered, what was chosen and what it costs. ADRs are short and immutable. When a decision changes, a new ADR supersedes the old one, and the old one is marked `Superseded by ADR-XXXX`.

## Rules

- Every new dependency ships with an ADR in the same change.
- Use [`template.md`](./template.md). File name: `NNNN-kebab-case-title.md`, numbered in order.
- Add the ADR to the index below.

## Index

| ADR                                                     | Title                                 | Status   |
| ------------------------------------------------------- | ------------------------------------- | -------- |
| [0001](./0001-record-architecture-decisions.md)         | Record architecture decisions         | Accepted |
| [0002](./0002-override-postcss-in-next-15.md)           | Override Next.js 15's nested postcss  | Accepted |
| [0003](./0003-formatting-and-lint-security.md)          | Prettier and ESLint security plugins  | Accepted |
| [0004](./0004-commit-hooks-and-conventional-commits.md) | Commit hooks and Conventional Commits | Accepted |
| [0005](./0005-vitest.md)                                | Vitest as the test runner             | Accepted |
