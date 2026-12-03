# Task Manager

A simple task manager built with Next.js 15 and tRPC. Tasks are kept in server memory.

> Work in progress. This README is completed at the end of the roadmap with architecture, decisions and Docker instructions.

## Requirements

Node.js 24 (see `.nvmrc`).

## Getting started

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

## Scripts

| Script                 | Purpose                                 |
| ---------------------- | --------------------------------------- |
| `npm run dev`          | Development server (Turbopack)          |
| `npm run build`        | Production build                        |
| `npm run start`        | Serve the production build              |
| `npm run lint`         | ESLint, including security rules        |
| `npm run typecheck`    | TypeScript check without emitting files |
| `npm run format`       | Format all files with Prettier          |
| `npm run format:check` | Fail if any file is not formatted       |
| `npm run test`         | Run the tests once (Vitest)             |
| `npm run test:watch`   | Run the tests in watch mode             |
| `npm run validate`     | Lint, typecheck, format check and tests |

## Contributing

`npm ci` installs the git hooks (Husky):

- **pre-commit**: ESLint and Prettier on staged files (lint-staged).
- **commit-msg**: [Conventional Commits](https://www.conventionalcommits.org/), checked by commitlint. Example: `feat(tasks): add delete mutation`.

## Documentation

See [`docs/`](./docs/README.md). Decisions are recorded as ADRs in [`docs/adr/`](./docs/adr/README.md).
