# ADR-0007: Zod as the single validation source

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

Task input is validated in two places: the backend must reject invalid data (for example, a task without a title), and the form must block submission and show the same messages. Rules written twice drift apart, and types written by hand drift from the rules.

## Options considered

| Option                             | Pros                                                                                                                              | Cons                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Manual checks + hand-written types | no dependency                                                                                                                     | rules duplicated on client and server; types can lie |
| Zod                                | the validator tRPC documents and supports; types derived with `z.infer`; works with react-hook-form through `@hookform/resolvers` | runtime dependency on the client bundle              |
| Valibot                            | smaller bundle                                                                                                                    | less common; less tooling and documentation          |
| Yup                                | well known with forms                                                                                                             | weaker TypeScript inference; not idiomatic with tRPC |

## Decision

Zod v4. All task input rules live in `src/shared/schemas/task.schema.ts` and are used by:

- the tRPC procedures (`.input(schema)`), so every request is validated at the boundary;
- the task form (`zodResolver(schema)`), so the user sees the same rules and messages before submitting.

Rules worth knowing:

- Write inputs use `z.strictObject`: unknown keys such as `id` or `createdAt` are rejected, so clients cannot set server-owned fields.
- The list input uses `z.object` (unknown keys stripped), because tRPC infinite queries add their own keys next to `cursor`.
- Strings are trimmed before length checks, so a title made of spaces is empty.
- Length limits are exported constants, reused by the form (for example, a character counter).

The service trusts its typed input and does not validate again. Every entry point must parse with these schemas.

## Consequences

- One change to a rule updates the backend, the form and the types together.
- Zod ships in the client bundle with the form.
- Domain rules that need stored state (for example, "task exists") stay in the service, not in the schemas.
