---
inclusion: always
---

# Structure

## Folders

```
src/
├── app/                  # Next.js routes. Thin: compose features, no business logic.
│   └── api/              # Route handlers: trpc/[trpc], health
├── middleware.ts         # per-request CSP + nonce (static headers are in next.config.ts)
├── config/               # Zod-validated environment
├── server/               # Backend. Never imported at runtime by client code.
│   ├── errors/           # DomainError base class (transport-neutral error kinds)
│   ├── trpc/             # init, procedures, context, middlewares, test-utils
│   ├── routers/_app.ts   # appRouter + `type AppRouter`
│   ├── security/         # CSP builder (pure, used by the middleware)
│   └── modules/<name>/   # entity, errors, repository (interface + impl), service, module wiring, router, tests
├── shared/               # Code used by both client and server (Zod schemas, constants)
├── trpc/                 # tRPC bindings for React: query-client, client.tsx, server.tsx, test-utils.tsx (tests only)
├── features/<name>/      # Frontend feature: components/, hooks/, query inputs
├── components/ui/        # Presentational primitives, no business rules
├── components/layout/    # App shell pieces: AppHeader, PageContainer, PageHeader
└── lib/                  # Small helpers with no app imports (cn, formatting, error messages, useHydrated)
test/                     # Test setup and stubs (setup-dom.ts, server-only stub), not test files
docs/                     # External documentation (architecture, technical, adr, frontend)
.github/                  # CI workflow, pull request template
.kiro/                    # Steering, hooks, skills
Dockerfile, docker-compose.yml, .dockerignore   # production image and local run
```

Create a folder when its first real file lands. No empty placeholders.

## Dependency rule

Dependencies point inward: `router → service → repository interface ← in-memory implementation`. Domain code (entity, errors, service) does not import tRPC, Next.js or React.

## Import rules

Enforced by ESLint (`@typescript-eslint/no-restricted-imports` in `eslint.config.mjs`). In flat config a later block replaces a rule instead of merging it, so each file must match only one of those blocks.

| Layer                                                                               | May import                                                                                      | Must not import (lint error)                                       |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `components/**` (`ui`, `layout`)                                                    | `@/lib/**`, React, `next/link`, `lucide-react`                                                  | `@/features/*`, `@/trpc/*`, `@/server/*`, `@tanstack/*`            |
| `features/*/components/**`                                                          | `@/components/**`, own hooks, `@/lib/**`, `@/shared/**`, server **types**                       | `@/trpc/*`, `@tanstack/*`, `@/server/*` at runtime                 |
| `features/*/hooks/**`                                                               | `@/trpc/client`, `@tanstack/react-query`, `sonner`, `@/shared/**`, `@/lib/**`, server **types** | `@/trpc/server`, `@/server/*` at runtime                           |
| `app/**` (except `app/api/**`), `lib/**`, `trpc/client.tsx`, `trpc/query-client.ts` | client-safe modules; `@/trpc/server` in Server Components; server **types**                     | `@/server/*` at runtime                                            |
| `app/api/**`                                                                        | `@/server/**` (route handlers are server code)                                                  | —                                                                  |
| `server/**`                                                                         | `@/shared/**`, `@/config/**`                                                                    | `@/app/*`, `@/features/*`, `@/components/*`, `@/trpc/*`, `@/lib/*` |

## Naming

- Files and folders: `kebab-case` (`task-card.tsx`, `in-memory-task.repository.ts`).
- Backend module files use a role suffix: `.entity.ts`, `.errors.ts`, `.repository.ts`, `.service.ts`, `.router.ts`.
- React components: `PascalCase`; props type `<Component>Props`.
- Hooks: `useX`, one hook per file.
- Named exports everywhere, except where Next.js requires a default export (`page`, `layout`, `loading`, `error`, `not-found`).
- Imports use the `@/` alias, never long relative paths across layers.
- Tests are colocated: `<file>.test.ts(x)`.
