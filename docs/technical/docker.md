# Docker

The image runs the production build of the whole app (pages and API) as one Node process. Decisions: [ADR-0015](../adr/0015-docker-image-and-compose.md).

## Run with Docker Compose

```bash
docker compose up --build --wait     # build, start, return when healthy
```

Open http://localhost:3000. Stop with `docker compose down`.

| Variable     | Default | Effect                                                                             |
| ------------ | ------- | ---------------------------------------------------------------------------------- |
| `SEED_TASKS` | `false` | `true` loads 30 sample tasks ([environment variables](./environment-variables.md)) |
| `APP_PORT`   | `3000`  | Host port (Compose only)                                                           |

```bash
SEED_TASKS=true docker compose up --build --wait                        # bash
$env:SEED_TASKS="true"; docker compose up --build --wait                # PowerShell
```

Compose reads these from the shell or from a `.env` file next to `docker-compose.yml`. The app's `.env.local` is not read by Compose.

## Run with plain Docker

```bash
docker build -t se-art .
docker run --rm --init -p 127.0.0.1:3000:3000 -e SEED_TASKS=true se-art
```

## What the image contains

| Stage     | Purpose                                            | In the final image |
| --------- | -------------------------------------------------- | ------------------ |
| `deps`    | `npm ci` (all dependencies, with a build cache)    | no                 |
| `build`   | `next build` → `.next/standalone`                  | no                 |
| `runtime` | `server.js`, traced `node_modules`, `.next/static` | yes                |

The base image is `node:24-alpine`, pinned to the Node major like `.nvmrc`. The runtime stage has no npm install, no source files, no dev dependencies and no package managers (npm, npx, corepack and yarn are removed). It runs as the unprivileged `node` user; the app files are owned by root, so the process cannot modify them.

## Hardening in `docker-compose.yml`

| Setting                                                                    | Why                                                                            |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `127.0.0.1:3000:3000`                                                      | the app has no authentication; do not expose it to the network                 |
| `init: true`                                                               | PID 1 forwards signals and reaps zombies; shutdown is clean and fast           |
| `read_only: true` + `tmpfs` (`/tmp`, `/app/.next/cache` owned by uid 1000) | nothing can be written to the container filesystem except the cache and `/tmp` |
| `cap_drop: [ALL]`                                                          | serving HTTP on port 3000 needs no Linux capabilities                          |
| `no-new-privileges`                                                        | blocks privilege escalation through setuid binaries                            |
| `deploy.resources.limits`                                                  | bounded CPU and memory                                                         |

## Health check

`HEALTHCHECK` in the Dockerfile calls `GET /api/health` every 30 seconds (15-second start period). `docker compose ps` shows `healthy`, and `docker compose up --wait` waits for it.

## Troubleshooting

| Symptom                                         | Cause                                                                                                      |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Container stays `unhealthy`, logs look fine     | `HOSTNAME` overridden: Next.js must listen on `0.0.0.0` (set in the Dockerfile)                            |
| Data is gone after a restart                    | expected: tasks live in memory                                                                             |
| `EROFS: read-only file system` in the logs      | something writes outside `/tmp` or `/app/.next/cache`; add a `tmpfs` entry only if the write is legitimate |
| `EACCES` / `Permission denied` on `.next/cache` | the `tmpfs` lost its `uid=1000,gid=1000` options; a bare `tmpfs` is owned by root                          |
