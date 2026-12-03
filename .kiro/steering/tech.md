---
inclusion: always
---

# Tech

## Stack

| Area          | Choice                                                                            | Constraint                                                                             |
| ------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Framework     | Next.js 15 (App Router, Turbopack)                                                | **Stay on 15.x**: the statement requires v15. Do not accept upgrade suggestions to 16. |
| UI runtime    | React 19.1                                                                        | `react` and `react-dom` exact-pinned to the same version                               |
| Language      | TypeScript, `strict`                                                              | no `any` without a written reason                                                      |
| API           | tRPC v11 + `@trpc/tanstack-react-query` + TanStack Query v5                       | all `@trpc/*` packages on the same version                                             |
| Validation    | Zod v4                                                                            | schemas live in `src/shared/schemas`                                                   |
| Serialization | superjson                                                                         | wired in tRPC init, client link and QueryClient hydration                              |
| Styling       | Tailwind CSS v4, `clsx` + `tailwind-merge`, `lucide-react`                        | no component libraries                                                                 |
| Forms         | react-hook-form + `@hookform/resolvers`                                           |                                                                                        |
| Feedback      | sonner                                                                            |                                                                                        |
| Tests         | Vitest, Testing Library, jsdom                                                    |                                                                                        |
| Quality       | ESLint (Next config + security plugins), Prettier, Husky, lint-staged, commitlint |                                                                                        |
| Runtime       | Node 24, Docker (`output: 'standalone'`)                                          |                                                                                        |

`package.json` has `overrides.next.postcss`. Next 15 pins a `postcss` version with known advisories; the override moves it to a patched release. Keep it until Next's own dependency is ≥ 8.5.23.

## Commands

| Command                           | Purpose                          |
| --------------------------------- | -------------------------------- |
| `npm run dev`                     | development server               |
| `npm run build`                   | production build                 |
| `npm run start`                   | serve the production build       |
| `npm run lint`                    | ESLint, including security rules |
| `npm run typecheck`               | `tsc --noEmit`                   |
| `npm run format` / `format:check` | Prettier write / check           |

`test`, `test:watch` and `validate` (lint + typecheck + test) are added next. Update this table when scripts change.

Files use LF line endings (`.gitattributes`, `.editorconfig`, Prettier). Run `npm run format` after generating files.

## Rules

- **English everywhere**: code, comments, docs, steering, hooks, skills, commit messages.
- **Every new dependency ships with an ADR** in `docs/adr/`, in the same change. Prefer what the platform and the current stack already provide before adding a library.
- **Conventional Commits**: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `ci:`, `build:`. One roadmap step per commit/PR.
- **Comments explain why**, never what. Decisions that are not obvious from the code get a short comment or an ADR.
- **Security by default**: validate at every trust boundary, no secrets in code or logs, no stack traces in production responses, no `dangerouslySetInnerHTML`.
- **Small steps**: a change is done only when lint, typecheck, tests and build pass.
