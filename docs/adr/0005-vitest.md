# ADR-0005: Vitest as the test runner

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The statement asks for nothing specific about tests, but the project plan requires unit tests on the backend (schemas, service, tRPC router) and on the frontend (form and components). The code is TypeScript and ESM, with the `@/` path alias.

## Options considered

| Option      | Pros                                                                                                                              | Cons                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Jest        | most widely known                                                                                                                 | needs a transform (`next/jest`, SWC or ts-jest) for TypeScript and ESM; slower startup |
| Vitest      | native TypeScript and ESM; Jest-compatible API (`describe`, `it`, `expect`, `vi`); fast watch mode; supports jsdom for components | adds Vite as a dev dependency                                                          |
| `node:test` | built into Node, no dependency                                                                                                    | no jsdom/component story, weaker mocking and matchers                                  |

## Decision

Vitest, configured in `vitest.config.mts`:

- `environment: "node"` for now. Component tests (jsdom + Testing Library) are added with the first UI component, each with its own ADR.
- Tests are colocated as `src/**/*.test.{ts,tsx}`.
- The `@/` alias is declared in the Vitest config, matching `tsconfig.json`, without a plugin.

Scripts: `test` (`vitest run --passWithNoTests`), `test:watch` (`vitest`), and `validate` (lint, typecheck, format check, tests).

## Consequences

- Tests run in CI with `npm run test` and locally in watch mode.
- `--passWithNoTests` keeps `validate` green before the first test exists. It stays: a broken `include` pattern would show up as zero tests in the output, and CI reports the test count.
- Keep the alias in `vitest.config.mts` in sync with `tsconfig.json` `paths`.
