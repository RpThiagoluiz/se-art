# ADR-0002: Override Next.js 15's nested postcss

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The statement requires Next.js 15. Every 15.x release pins `postcss@8.4.31` exactly, and `npm audit --audit-level=high` reports it: four advisories affect `postcss <= 8.5.22` (GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849), covering XSS in stringified CSS and source-map file disclosure.

- Next 15.5.29 is the latest 15.x release, so no 15.x update fixes it.
- `npm audit fix --force` installs Next 16, which breaks the v15 requirement.
- Next uses this copy at build time on our own CSS, so the practical risk is low. The finding is still real, and it would fail the audit step in CI.

## Options considered

| Option                                                               | Pros                                    | Cons                                                             |
| -------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| Upgrade to Next 16                                                   | fixes it upstream                       | violates the statement; major upgrade                            |
| Ignore the advisory in CI (`--audit-level=critical` or an allowlist) | no dependency change                    | hides a real finding; weakens the gate for every future advisory |
| npm `overrides` for Next's `postcss`                                 | stays on Next 15; audit clean; one line | Next runs a `postcss` version it was not released with           |

## Decision

Add to `package.json`:

```json
"overrides": { "next": { "postcss": "^8.5.34" } }
```

`postcss` follows semver, and 8.4 → 8.5 is a minor update. Next's nested copy now dedupes to the same version used by Tailwind.

## Consequences

- `npm ci` reports 0 vulnerabilities. Lint, build and the compiled Tailwind CSS were verified after the change.
- If a future `postcss` minor breaks Next's CSS pipeline, `npm run build` fails. Pinning the override to an exact version is the fallback.
- When the override was first added, npm kept the stale lockfile entry `node_modules/next/node_modules/postcss`. Deleting that entry and running `npm install` applied it. The same applies when changing the override.
- Remove the override when Next's own `postcss` dependency is ≥ 8.5.23.
