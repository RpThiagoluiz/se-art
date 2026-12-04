# ADR-0021: react-hook-form with the Zod resolver

- **Status**: Accepted
- **Date**: 2026-12-04

## Context

The create and edit pages share one task form. It must validate on the client with the same rules as the server ([ADR-0007](./0007-zod-as-the-single-validation-source.md)), show each message under its field, focus the first invalid field on submit, report the submitting state, and place server validation errors under the matching fields. The statement asks for react-hook-form.

## Options considered

| Option                                    | Pros                                                                                                                                                                                           | Cons                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `useState` per field + manual Zod parse   | no dependency                                                                                                                                                                                  | touched/dirty tracking, focus on error, submit state and errors by hand     |
| React 19 `useActionState` + Server Action | no dependency; works without JavaScript                                                                                                                                                        | a second write path next to tRPC; validation messages appear only on submit |
| `react-hook-form` + `@hookform/resolvers` | named in the statement; uncontrolled inputs, so typing does not re-render the whole form; `onTouched` mode, focus on error, `setError`, `isSubmitting` built in; `zodResolver` supports Zod v4 | two dependencies                                                            |

## Decision

`react-hook-form` with `zodResolver(taskFormSchema, undefined, { raw: true })` from `@hookform/resolvers`. `taskFormSchema` is `createTaskInputSchema` plus an optional status for the edit page. The form validates with the schema but submits the values as typed; the server parses them with its own input schema, which trims the title and turns an empty description into `null`. Without `raw`, the form would submit the schema's output, and `description: null` is not a valid create input.

## Consequences

- The form and the tRPC procedures validate with the same schema module, so the client bundle of the form pages includes Zod: `/tasks/new` and `/tasks/[id]/edit` are about 116–119 kB in `next build`, against about 10 kB for the list. Other client code keeps importing `@/shared/task-constants`.
- Server validation errors arrive as `error.data.zodError.fieldErrors` ([ADR-0010](./0010-trpc-api-layer.md)) and are applied with `setError`.
- Inputs are uncontrolled: react-hook-form sets their values through refs after hydration. The form also passes `defaultValue` to each input, so the server-rendered HTML of the edit page already shows the task.
