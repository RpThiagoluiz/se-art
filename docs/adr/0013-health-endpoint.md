# ADR-0013: Health endpoint

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

Docker's `HEALTHCHECK` and the CI pipeline need a cheap, reliable way to know the app is up. They use plain HTTP tools (`wget`, `curl`, `fetch`) and only look at the status code and a small JSON body.

## Options considered

| Option                            | Pros                                                      | Cons                                                                                                      |
| --------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Probe the home page (`/`)         | nothing to add                                            | renders a full page per probe; a page error looks like a dead server                                      |
| A tRPC procedure (`health.check`) | same stack as the rest of the API                         | superjson-encoded and tRPC-shaped responses are awkward for `wget`/`curl`; ties liveness to the API layer |
| `GET /api/health` route handler   | ~15 lines; no dependency; plain JSON; independent of tRPC | one more route                                                                                            |

## Decision

`GET /api/health` as a plain route handler (`src/app/api/health/route.ts`, logic in `src/server/modules/health/`):

```json
{
  "status": "ok",
  "version": "0.1.0",
  "uptimeSeconds": 42,
  "timestamp": "2026-12-03T10:00:00.000Z"
}
```

- Always on, `Cache-Control: no-store`, so a cached 200 cannot hide a dead server.
- Liveness only: there are no external dependencies (database, queue) to check.
- Exposes nothing beyond status, app version, uptime and server time.

## Consequences

- The Docker `HEALTHCHECK` and the CI smoke test call `/api/health`. Its path and 200 response are a contract.
- If a real dependency is added (a database), a readiness check belongs here too, and this ADR is superseded.
