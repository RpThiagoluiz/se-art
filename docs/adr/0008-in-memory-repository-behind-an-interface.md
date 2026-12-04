# ADR-0008: In-memory repository behind an interface

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The statement requires tasks to be kept in memory, with no database. Storage is also the part of this application most likely to change if it grew. In Next.js, the API route handler and Server Components can load the same module in different bundles, and development HMR re-evaluates modules. Each copy of a module-level variable would be a separate store.

## Options considered

| Option                                                       | Pros                                                                                      | Cons                                                         |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Module-level array used directly by the router               | least code                                                                                | storage mixed with rules; one store per bundle; reset on HMR |
| Repository interface + in-memory class, kept on `globalThis` | service independent of storage; one store per process; easy to test with a fresh instance | one interface and one wiring file                            |
| SQLite or another embedded database                          | real persistence                                                                          | contradicts the statement                                    |

## Decision

- `TaskRepository` (interface, async) is the port the service depends on.
- `InMemoryTaskRepository` implements it with a `Map`, and returns copies (`structuredClone`) so callers cannot change stored state by reference.
- `task.module.ts` wires the module and keeps the repository instance on `globalThis`, so all bundles in a process and HMR reloads share one store.
- The service is created with `createTaskService({ repository, now, generateId })`. Tests pass a fresh repository and a controlled clock.
- With `SEED_TASKS=true` (default `false`, in any environment), the repository starts with 30 sample tasks, so the list and infinite scroll can be tried at once. One explicit switch instead of "seed when `NODE_ENV` is development" keeps local runs and the Docker image behaving the same way. See [environment variables](../technical/environment-variables.md).

## Consequences

- Data is lost on restart, and it is not shared between processes. The app must run as a single process (one container), not on serverless platforms that start many instances.
- Replacing storage means writing one class that implements `TaskRepository`. The service, router and tests stay as they are.
- The async interface costs nothing in memory and avoids changing every call when a real database arrives.
