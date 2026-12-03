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

## Documentation

See [`docs/`](./docs/README.md). Decisions are recorded as ADRs in [`docs/adr/`](./docs/adr/README.md).
