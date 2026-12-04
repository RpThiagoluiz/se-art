# Continuous integration

GitHub Actions, defined in `.github/workflows/ci.yml`. Decisions: [ADR-0016](../adr/0016-ci-pipeline.md).

## When it runs

| Event                                     | Jobs                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Push to `development`                     | `quality` → `docker`                                                                             |
| Pull request to `development`             | `quality` → `docker`, `commits`                                                                  |
| Pull request from `development` to `main` | `commits` only: the push to `development` already ran `quality` and `docker` on the same commits |
| Manual (`workflow_dispatch`)              | `quality` → `docker`                                                                             |

A newer run on the same branch or PR cancels the one in progress.

## Jobs

| Job       | What it proves                                                                                                         | Reproduce locally                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `quality` | code is linted (security rules included), typed, formatted, tested, free of high-severity advisories, and builds       | `npm ci && npm run validate && npm audit --audit-level=high && npm run build`                  |
| `commits` | every commit in the PR follows Conventional Commits                                                                    | `npx commitlint --from origin/main --to HEAD`                                                  |
| `docker`  | the image builds, starts healthy, serves `/api/health` and the tRPC API, sends the CSP header and does not run as root | `docker compose up --build --wait`, then the curl commands from the workflow's smoke test step |

On failure, the `docker` job prints the container logs.

## Security of the pipeline

- The workflow token can only read the repository (`permissions: contents: read`), and checkout does not keep credentials.
- Only official actions (`actions/*`, `docker/*`), pinned to their major version.
- Values from the event payload reach scripts through environment variables, never by interpolating `${{ }}` into commands.
- Nothing is pushed or deployed.
