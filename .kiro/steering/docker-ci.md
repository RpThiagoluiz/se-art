---
inclusion: fileMatch
fileMatchPattern:
  [
    "Dockerfile",
    ".dockerignore",
    "docker-compose.yml",
    ".github/**",
    "next.config.ts",
  ]
---

# Docker and CI

## Image (`Dockerfile`)

- Three stages: `deps` (`npm ci`, `HUSKY=0`), `build` (`next build`), `runtime` (only `.next/standalone` + `.next/static`). Never run `npm install` in the runtime stage.
- `next.config.ts` must keep `output: "standalone"`.
- Base image `node:24-alpine` through `ARG NODE_IMAGE`: pinned to the Node major. A Node major upgrade changes `.nvmrc`, `engines`, `@types/node` and this tag together.
- Runtime runs as `USER node`; app files stay owned by root. Only `.next/cache` is writable. Package managers are removed from the runtime stage; do not add steps that need them there.
- Keep `HOSTNAME=0.0.0.0`: Docker sets `HOSTNAME` to the container id, and Next.js would bind to it and fail the health check.
- `HEALTHCHECK` calls `/api/health`. Do not change the path without updating the Dockerfile, CI and docs.
- Anything read from disk at run time must be listed in `outputFileTracingIncludes`, or the standalone build will not ship it.
- Secrets never go into the image: `.env*` is in `.dockerignore`; configuration comes from runtime environment variables.

## Compose (`docker-compose.yml`)

- Port published on `127.0.0.1` only; `init: true`; `read_only: true` with `tmpfs` for `/tmp` and `/app/.next/cache` (`uid=1000,gid=1000`, otherwise the `node` user cannot write it); `cap_drop: [ALL]`; `no-new-privileges`; CPU and memory limits; one replica.
- New writable paths need a `tmpfs` entry and a reason.
- No `version:` key (obsolete in the Compose specification).

## CI (`.github/workflows/ci.yml`)

- Triggers: push to `development`, pull requests to `main` and `development`, `workflow_dispatch`.
- Jobs: `quality` → `docker`; `commits` on pull requests.
- No duplicate runs: `quality` (and therefore `docker`) skips pull requests whose head is `development`, because the push to `development` already checked those commits. Keep that `if:` when editing triggers.
- `permissions: contents: read` at workflow level. Grant more only to the job that needs it, with a comment.
- Use only official actions (`actions/*`, `docker/*`), pinned to their major tag (`@v7`). There is no update bot; do not pin to SHAs without adding one.
- `actions/checkout` with `persist-credentials: false`.
- Never interpolate `${{ github.event.* }}` into `run:`. Pass it through `env:` and quote it (`"$VAR"`).
- The `docker` job tests the built image through `docker-compose.yml` (`--no-build --wait`), so Compose and CI cannot drift apart.

## Documentation

Changes here update `docs/technical/docker.md` or `docs/technical/ci.md`, and an ADR when a decision changes.
