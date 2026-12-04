# ADR-0016: CI pipeline

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

Local hooks can be skipped with `--no-verify`, so the repository needs an independent check. The minimum the project asked for: run the tests and start the app in Docker. Work reaches `development` through pull requests and pushes, and `development` reaches `main` through a pull request.

## Options considered

What to run:

| Option                                    | Pros                                                                                                 | Cons                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Tests only                                | fast                                                                                                 | a broken image or startup is found later                    |
| Quality job, then build and run the image | catches lint, types, tests, audit, build and runtime problems; tests the artifact, not just the code | a few more minutes per run                                  |
| Also push the image to a registry         | ready to deploy                                                                                      | there is no deployment; needs write permissions and secrets |

How to reference third-party actions:

| Option            | Pros                                                                  | Cons                                                              |
| ----------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Full commit SHA   | immutable; a moved tag cannot change what runs                        | needs an update bot (Dependabot), or it freezes with known issues |
| Major tag (`@v7`) | receives fixes with no maintenance; breaking changes need a new major | trusts the action owner not to move the tag maliciously           |

## Decision

`.github/workflows/ci.yml` runs on push to `development`, on pull requests to `main` and `development`, and manually:

| Job       | Steps                                                                                                                                               | Runs                                                  |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `quality` | `npm ci`, lint, typecheck, format check, tests, `npm audit --audit-level=high`, build                                                               | push, manual, and PRs whose head is not `development` |
| `commits` | commitlint on every commit of the pull request                                                                                                      | pull requests                                         |
| `docker`  | build the image (Buildx, GitHub cache), `docker compose up --wait` with `SEED_TASKS=true`, smoke test: health, tRPC list, CSP header, non-root user | after `quality` passes                                |

No duplicate runs:

- A PR from a feature branch to `development` triggers only `pull_request` (pushes run CI only on `development`).
- A PR from `development` to `main` has the same commits the push to `development` already checked, so `quality` and `docker` skip it; `commits` still runs.
- `concurrency` cancels an outdated run when a newer commit arrives on the same branch or PR.

Practices:

- `permissions: contents: read`; checkout with `persist-credentials: false`.
- Actions are official (`actions/*`, `docker/*`) and pinned to their major tag.
- Event data goes into scripts through `env`, never interpolated into the command.
- No image push and no deployment.

## Consequences

- A green run means the code passes every check and the container starts healthy and serves the API.
- Action updates within a major arrive automatically. A new major needs a manual change.
- Merging a PR into `development` runs CI again on the push. That run checks the merged result, which can differ from the PR branch.
- Switching to SHA pinning makes sense if the project adds an update bot or uses third-party actions outside `actions/*` and `docker/*`.
