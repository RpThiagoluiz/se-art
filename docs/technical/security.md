# Security

What the app does to stay safe, where it lives, and what it deliberately does not cover.

## Input and API

| Measure                                                                                       | Where                                                                                        |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Every tRPC input is validated with Zod: strings trimmed and length-limited, ids must be UUIDs | `src/shared/schemas/task.schema.ts`                                                          |
| Write inputs reject unknown keys, so clients cannot set `id` or `createdAt`                   | `z.strictObject` in the same file                                                            |
| Mutations only through `POST` (a `GET` gets 405)                                              | tRPC default, covered by `route.test.ts`                                                     |
| Mutations rate limited: 30 per minute per client, then 429                                    | `src/server/trpc/middlewares/rate-limit.ts`, [ADR-0012](../adr/0012-rate-limit-mutations.md) |
| No stack traces in production; unexpected errors say "Internal server error"                  | `errorFormatter` in `src/server/trpc/init.ts`                                                |
| Only unexpected errors are logged, never request input                                        | `src/app/api/trpc/[trpc]/route.ts`                                                           |
| Stored tasks are returned as copies, never by reference                                       | `in-memory-task.repository.ts`                                                               |

## Browser

| Measure                                                                                                                      | Where                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Nonce-based Content-Security-Policy, new nonce per request                                                                   | `src/middleware.ts`, [ADR-0014](../adr/0014-security-headers-and-csp.md) |
| `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`; no `X-Powered-By` | `next.config.ts`                                                         |
| React escaping; `dangerouslySetInnerHTML` is a lint error                                                                    | `eslint.config.mjs` (`react/no-danger`)                                  |
| DOM sinks (`innerHTML`, `document.write`...) are lint errors                                                                 | `eslint-plugin-no-unsanitized`                                           |

## Server and configuration

| Measure                                                                                                                       | Where                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Server modules import `server-only`; importing them from client code fails the build                                          | `src/server/**`, `src/config/env.ts`, `src/trpc/server.tsx`                               |
| Layer boundaries are lint errors: client code may import server **types** only; UI components cannot reach tRPC or the server | `eslint.config.mjs` (`@typescript-eslint/no-restricted-imports`)                          |
| Environment validated at startup; invalid values stop the server                                                              | `src/config/env.ts`                                                                       |
| Sample data is off by default (`SEED_TASKS=false`)                                                                            | [environment variables](./environment-variables.md)                                       |
| The health endpoint exposes only status, app version, uptime and time                                                         | `src/server/modules/health/health.service.ts`, [ADR-0013](../adr/0013-health-endpoint.md) |

## Code and supply chain

| Measure                                                                                                      | Where                                                                        |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `eslint-plugin-security` (eval, unsafe regex, child_process, non-literal fs paths); any warning fails lint   | `eslint.config.mjs`, [ADR-0003](../adr/0003-formatting-and-lint-security.md) |
| `npm audit --audit-level=high` reports nothing; Next 15's vulnerable nested `postcss` is overridden          | [ADR-0002](../adr/0002-override-postcss-in-next-15.md)                       |
| Lockfile committed; installs with `npm ci`                                                                   | `package-lock.json`                                                          |
| CI token is read-only; only official actions, pinned to their major version; event data passed through `env` | `.github/workflows/ci.yml`, [ADR-0016](../adr/0016-ci-pipeline.md)           |

## Container

| Measure                                                                                                 | Where                                                             |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Runtime image has only the standalone server: no npm install, no sources, no dev dependencies           | `Dockerfile`, [ADR-0015](../adr/0015-docker-image-and-compose.md) |
| Runs as the unprivileged `node` user; app files owned by root                                           | `Dockerfile`                                                      |
| Read-only filesystem except `/tmp` and the Next.js cache; all capabilities dropped; `no-new-privileges` | `docker-compose.yml`                                              |
| Port published on `127.0.0.1` only                                                                      | `docker-compose.yml`                                              |
| Base image pinned to the Node major (`node:24-alpine`), so rebuilds pick up security patches            | `Dockerfile`                                                      |
| No package managers in the running container (npm, npx, corepack, yarn removed)                         | `Dockerfile`                                                      |
| PID 1 is an init process (`init: true`), so shutdown signals reach Node                                 | `docker-compose.yml`                                              |

## Out of scope

- **Authentication and authorization**: the statement has no users. Anyone who can reach the server can change tasks.
- **TLS, HSTS**: belong to the proxy in front of the app in a real deployment.
- **Distributed rate limiting**: the limiter is per process and trusts `x-forwarded-for`; see ADR-0012.
- **CSRF tokens**: there are no cookies or sessions, so a cross-site request carries no credentials to abuse. Revisit if authentication is added.
