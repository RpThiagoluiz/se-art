# ADR-0015: Docker image and Docker Compose

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

The app must run as a single process because tasks live in memory ([ADR-0008](./0008-in-memory-repository-behind-an-interface.md)). Anyone checking the project should start it with one command, and CI must test the same artifact that would be deployed. The image should be small, reproducible and run with the least privileges possible.

## Options considered

| Option                                        | Pros                                                                            | Cons                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `npm ci && npm start` in one stage            | simplest Dockerfile                                                             | ships dev dependencies, sources and npm; large image; runs as root |
| Multi-stage build with `output: "standalone"` | runtime has only the traced server files; no `npm install` in the runtime stage | Next.js-specific output layout                                     |
| Distroless runtime                            | smallest attack surface                                                         | no shell or `wget` for the health check; harder to debug           |

## Decision

**Image** (`Dockerfile`), three stages on `node:24-alpine`. The tag pins the Node major, matching `.nvmrc`: security patches arrive on rebuild, breaking upgrades do not.

1. `deps`: `npm ci` with a BuildKit cache; `HUSKY=0` because git hooks have no use in the build.
2. `build`: `next build` producing `.next/standalone`.
3. `runtime`: only `.next/standalone` and `.next/static`, owned by root and run as the image's unprivileged `node` user. No npm install and no source files. The base image's package managers (npm, npx, corepack, yarn) are deleted, because `node server.js` needs none of them.

Runtime settings:

- `HOSTNAME=0.0.0.0`: Docker sets `HOSTNAME` to the container id, and Next.js would bind to that address only.
- `HEALTHCHECK` calls `GET /api/health` with `wget` ([ADR-0013](./0013-health-endpoint.md)).
- `NEXT_TELEMETRY_DISABLED=1`, `SEED_TASKS=false` by default.

**Compose** (`docker-compose.yml`), for running it locally with one command:

- Port bound to `127.0.0.1` only, because the app has no authentication.
- `init: true`, so signals reach Node and `docker compose down` stops it fast.
- `read_only: true` with `tmpfs` for `/tmp` and `/app/.next/cache` (the cache owned by uid 1000, the `node` user), `cap_drop: [ALL]`, `no-new-privileges`.
- CPU and memory limits, one replica.

## Consequences

- `docker compose up --build` builds and starts the app; `--wait` returns once the health check passes. CI uses the same file.
- Verified locally: healthy in about 6 seconds; tRPC create and list work; `/app` is read-only while the cache and `/tmp` are writable; PID 1 is `docker-init`; the process runs as `node` with no capabilities (`CapEff: 0`) and `NoNewPrivs: 1`; `docker compose stop` exits cleanly in under a second.
- Deleting the package managers in a later layer removes them from the running filesystem and from vulnerability scans, but does not shrink the image, because the base layers still hold them.
- Rebuilding at a different time can pull a newer Node 24 patch. Reproducibility is per build, not across builds.
- The standalone build only includes files its tracing sees. Anything read from disk at run time must be added with `outputFileTracingIncludes`.
- Data is lost when the container stops. Scaling to more replicas would need a shared store behind `TaskRepository`.
- Revisit distroless if the image ever runs in production; the health check would then need a small Node script instead of `wget`.
