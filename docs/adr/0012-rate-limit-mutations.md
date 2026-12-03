# ADR-0012: In-memory rate limit for mutations

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The API is public and the store is in memory. A script sending thousands of `task.create` calls would fill the process memory. Security is a stated requirement of the project, but the app runs as a single process with no external infrastructure.

## Options considered

| Option                                                    | Pros                                                     | Cons                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| No limit                                                  | nothing to maintain                                      | trivial to exhaust memory                                                      |
| A library (`rate-limiter-flexible`, `@upstash/ratelimit`) | battle-tested algorithms; shared stores (Redis)          | a dependency, and Upstash needs an external service, for a single-process demo |
| Reverse proxy or platform limits                          | the right place in production                            | not available when running the container locally                               |
| Small fixed-window limiter in a tRPC middleware           | no dependency; ~50 lines; tested; applies only to writes | per process; resets on restart; client identity from headers is spoofable      |

## Decision

A fixed-window limiter (`src/server/trpc/rate-limit.ts`) applied by `mutationProcedure`:

- 30 mutations per minute per client key. Queries are not limited.
- Client key: first `x-forwarded-for` entry, then `x-real-ip`, then `"anonymous"`.
- When exceeded: `TOO_MANY_REQUESTS` (HTTP 429) with a message saying how many seconds to wait.
- Expired windows are swept once more than 10,000 keys are tracked, so the limiter's own memory stays bounded.
- One limiter per process on `globalThis`, for the same reason as the task repository.

## Consequences

- This is best-effort abuse protection, not a security boundary: anyone can send a different `x-forwarded-for`. Behind a trusted proxy, the proxy should set that header and also enforce limits.
- Without proxy headers, all clients share the `"anonymous"` key. Fine for a local demo; documented here.
- Replacing it with a library or a shared store means changing only the `RateLimiter` implementation.
