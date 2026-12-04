---
inclusion: always
---

# Product

## What this is

A technical test: a simple task manager built with Next.js 15 and tRPC. Tasks live in memory on the server (no database). The evaluator's own guidance is **"less is more: build something simple but functional"**. Every change should be judged against that: working, readable, well separated, no ceremony.

## Scope

Backend (tRPC):

- Task CRUD: `task.list` (cursor-paginated), `task.getById`, `task.create`, `task.update`, `task.delete`.
- A task cannot be created without a title.
- Every task is created as `pending`. The status changes only through `task.update` (the edit page); `task.create` rejects a `status`.
- Operations fail with meaningful errors (for example, updating a task that does not exist returns `NOT_FOUND`).

Frontend:

- `/tasks`: list pre-loaded with SSR, simple layout, delete directly from the list with success/error feedback, infinite scroll (bonus).
- Create and edit pages sharing one form, built with function components and hooks, validated on the client (no submit without a title).
- Clear loading, success and error states for every operation, for errors coming from both the backend and the frontend.

Operations:

- `GET /api/health` for Docker and CI.
- Docker image that runs the whole app.
- GitHub Actions pipeline: quality checks, then build and health-check the container.

## Task model

The statement names the fields in Portuguese. The code uses English everywhere; the mapping is documented in an ADR and in the README.

| Statement     | Code          | Notes                                                                        |
| ------------- | ------------- | ---------------------------------------------------------------------------- |
| `id`          | `id`          | generated (`crypto.randomUUID()`)                                            |
| `titulo`      | `title`       | required, trimmed                                                            |
| `descricao`   | `description` | optional                                                                     |
| `dataCriacao` | `createdAt`   | `Date`, set by the server                                                    |
| _(added)_     | `status`      | `pending` (every new task), `in_progress`, `completed`; changed on edit only |

## Out of scope

Authentication, persistent storage, dark mode, status filtering, E2E tests, deployment. Do not add them unless explicitly asked.
