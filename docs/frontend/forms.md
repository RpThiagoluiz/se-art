# Form guide

How the task form is built, step by step, from the shared rules to the pages. Read it to change the form or to build another one the same way. The runtime flow (what happens on submit, verified behavior) is in the [frontend architecture](../architecture/frontend.md#forms); the library choice in [ADR-0021](../adr/0021-react-hook-form.md).

```
src/shared/schemas/task.schema.ts         1. rules (Zod), shared with the API
src/features/tasks/task-form-values.ts    2. form values and defaults
src/features/tasks/save-task-result.ts    3. what a submit can return
src/features/tasks/hooks/use-*-task.ts    4. the mutation hooks
src/features/tasks/components/task-form.tsx   5–8. the form
src/features/tasks/components/{create,edit}-task-form.tsx   9. glue
src/app/tasks/new/page.tsx, [id]/edit/page.tsx               10. pages
```

## 1. Rules live in the shared schema

The form validates with the same Zod rules the tRPC procedures use, so the browser and the server never disagree:

```ts
export const createTaskInputSchema = z.strictObject({
  title: titleSchema, // trimmed, required, ≤ 120
  description: descriptionSchema.optional().transform((value) => value ?? null),
});

export const taskFormSchema = createTaskInputSchema.extend({
  status: taskStatusSchema.optional(), // only the edit page shows it
});
```

Messages are written in the schema ("Title is required"), so the form, the API and the tests show the same text. Client code other than the form imports constants from `@/shared/task-constants`, which has no Zod, to keep Zod out of other pages' bundles.

## 2. Form values and defaults

```ts
export type TaskFormValues = z.input<typeof taskFormSchema>; // { title; description?; status? }

export const EMPTY_TASK_FORM_VALUES: TaskFormValues = {
  title: "",
  description: "",
};

export function toTaskFormValues(task: Task): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? "",
    status: task.status,
  };
}
```

The form holds what the user types (`z.input`), not what the server stores: an empty description is `""` in the form and becomes `null` on the server.

## 3. What a submit returns

The form never sees tRPC errors. The hooks translate them into a `SaveTaskResult`:

```ts
type SaveTaskResult =
  | { status: "saved" }
  | { status: "not-found" }
  | {
      status: "failed";
      message: string;
      fieldErrors: Partial<Record<"title" | "description", string>>;
    };
```

`toSaveTaskFailure(error, fallback)` builds it: `NOT_FOUND` → `not-found`; a validation error → its per-field messages (`getFieldErrors()`); anything else → a readable message (`getErrorMessage()`).

## 4. The mutation hooks

```ts
export function useCreateTask() {
  const mutation = useMutation(
    trpc.task.create.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(trpc.task.list.pathFilter()),
    }),
  );

  async function createTask({
    title,
    description,
  }: TaskFormValues): Promise<SaveTaskResult> {
    try {
      await mutation.mutateAsync({ title, description });
    } catch (error) {
      return toSaveTaskFailure(error, CREATE_FAILED_MESSAGE);
    }
    toast.success("Task created");
    router.push("/tasks");
    return { status: "saved" };
  }

  return { createTask };
}
```

- The list refresh runs **inside** `onSuccess` and is awaited, so the form stays busy until the list is fresh.
- `createTask` picks `title` and `description` by name. Every task starts as `pending`, and `task.create` rejects a `status`.
- `useUpdateTask(id)` sends `{ id, ...values }`, writes the returned task into the `getById` cache and refreshes the list. On `NOT_FOUND` it also refreshes the list, so the stale card disappears.
- Toasts and navigation happen in the hook, never in the form.

## 5. Set up react-hook-form

```tsx
const {
  register,
  handleSubmit,
  setError,
  control,
  formState: { errors, isSubmitting, isSubmitSuccessful },
} = useForm({
  resolver: zodResolver(taskFormSchema, undefined, { raw: true }),
  mode: "onTouched",
  defaultValues,
});
```

| Option                | Why                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `zodResolver(schema)` | one set of rules; on an invalid submit react-hook-form shows every message and focuses the first invalid field                        |
| `raw: true`           | submit the values as typed. Without it the form would submit the schema's output, and `description: null` is not a valid create input |
| `mode: "onTouched"`   | a field shows its error after the user leaves it, then updates while they type; no error appears on a field nobody has touched        |

Submit is never disabled for validation; it is disabled only while saving.

## 6. Build each field with `FormField`

`FormField` renders the label, the message line and an optional counter, and passes the wiring to the control through a render prop:

```tsx
<FormField label="Title" error={errors.title?.message}>
  {(field) => (
    <Input
      {...field}                       // id, aria-invalid, aria-describedby
      {...register("title")}           // name, ref, onChange, onBlur
      defaultValue={defaultValues.title}
      required
      autoComplete="off"
      autoFocus={autoFocus}
      readOnly={isBusy}
    />
  )}
</FormField>

<FormField
  label="Description"
  optional
  error={errors.description?.message}
  count={{ value: description.length, max: TASK_DESCRIPTION_MAX_LENGTH }}
>
  {(field) => <Textarea {...field} {...register("description")} defaultValue={defaultValues.description} readOnly={isBusy} />}
</FormField>
```

- **`defaultValue` as well as `defaultValues`.** react-hook-form sets values through refs after hydration. Passing `defaultValue` puts them in the server HTML, so the edit page shows the task before JavaScript runs.
- **`required` with `noValidate` on the form**: screen readers announce "required", and the browser shows no native bubble.
- **The message line is always reserved.** With `onTouched`, leaving an empty title on the way to the submit button shows the error. If that pushed the button down between mouse-down and mouse-up, the click would be lost. `FormField` keeps a `min-h-5` line under every control, so nothing moves.
- **The counter** reads the value with `useWatch({ control, name: "description" })` and turns amber from 90 % of the limit. It is linked with `aria-describedby`, after the error.

The status uses native radios, so `register()` spreads onto every option:

```tsx
{
  showStatus && (
    <SegmentedControl
      legend="Status"
      options={STATUS_OPTIONS}
      defaultValue={defaultValues.status}
      disabled={isBusy}
      {...register("status")}
    />
  );
}
```

## 7. Handle the result

```tsx
async function submit(values: TaskFormValues) {
  const result = await onSubmit(values);
  if (result.status === "saved") return;

  if (result.status === "not-found") {
    setError("root", {
      type: "not-found",
      message: "This task no longer exists.",
    });
    return;
  }

  const fields = Object.keys(result.fieldErrors) as TaskFormField[];
  if (fields.length === 0) {
    setError("root", { type: "server", message: result.message });
    return;
  }
  fields.forEach((field, index) =>
    setError(
      field,
      { type: "server", message: result.fieldErrors[field] },
      { shouldFocus: index === 0 },
    ),
  );
}
```

| Result                      | Shown as                                                             |
| --------------------------- | -------------------------------------------------------------------- |
| server validation error     | the message under each field; focus on the first                     |
| rate limit, network, server | an `Alert` at the top of the form                                    |
| `not-found` (edit)          | an `Alert` "This task no longer exists." with a "Back to tasks" link |

The resolver replaces all errors on the next submit, which clears the alert. A field's server error clears when the user edits that field and it passes validation.

## 8. Busy and locked states

```tsx
const isBusy = isSubmitting || isSubmitSuccessful;
```

While saving, the submit button shows a spinner and "Saving…", text fields are read-only and the radios are disabled. After a successful save the form **stays** locked: the hook has already called `router.push`, and the user must not submit again while the next page loads. `isSubmitSuccessful` is `false` whenever `submit` called `setError`, so a failed save unlocks the form.

Actions: on mobile both buttons are full width with the primary on top (`flex-col-reverse`); from `sm` they are right-aligned with the primary last.

## 9. Connect the form to a hook

```tsx
export function CreateTaskForm() {
  const { createTask } = useCreateTask();
  return <TaskForm submitLabel="Create task" autoFocus onSubmit={createTask} />;
}

export function EditTaskForm({ id }: EditTaskFormProps) {
  const task = useTask(id);
  const { updateTask } = useUpdateTask(id);
  return (
    <TaskForm
      defaultValues={toTaskFormValues(task)}
      submitLabel="Save changes"
      showStatus
      onSubmit={updateTask}
    />
  );
}
```

`TaskForm` knows nothing about creating or updating: it gets `defaultValues`, labels and an `onSubmit` that returns a `SaveTaskResult`.

## 10. The pages

```tsx
// src/app/tasks/[id]/edit/page.tsx
export default async function EditTaskPage({ params }: EditTaskPageProps) {
  const { id } = await params;
  try {
    await getQueryClient().fetchQuery(trpc.task.getById.queryOptions({ id }));
  } catch (error) {
    if (isMissingTask(error)) notFound(); // NOT_FOUND or an id that is not a UUID
    throw error;
  }
  return (
    <PageContainer width="form">
      <PageHeader
        title="Edit task"
        description="…"
        back={{ href: "/tasks", label: "Tasks" }}
      />
      <HydrateClient>
        <EditTaskForm id={id} />
      </HydrateClient>
    </PageContainer>
  );
}
```

- `params` is a promise in Next.js 15.
- The page and `useTask(id)` use the same `{ id }` input, so the browser finds the task in the hydrated cache and does not fetch it again.
- `notFound()` runs before any HTML is sent, so an unknown id answers 404.
- `/tasks/new` needs no data: it renders `CreateTaskForm` directly.

## 11. Tests

| File                       | Covers                                                                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `task-form.test.tsx`       | no submit without a title, focus on the invalid field, blur validation, submitted values, defaults, server field errors, alert cleared on the next submit, not found, busy and locked states |
| `form-field.test.tsx`      | label, `aria-invalid`, `aria-describedby` with error and counter                                                                                                                             |
| `use-create-task.test.tsx` | created as `pending`, list refreshed, toast, navigation; server field errors; rate limit                                                                                                     |
| `use-update-task.test.tsx` | task and list refreshed, toast, navigation; task deleted elsewhere                                                                                                                           |

The form tests pass `onSubmit` as a mock; the hook tests run the real router through `createTRPCTestWrapper()`. Layout effects (the reserved message line, focus after a real click) were checked in a browser, because jsdom has no layout.

## Adding a field

1. Add the rule to the schema in `src/shared/schemas/task.schema.ts` and test it in `task.schema.test.ts`.
2. Add it to the entity (`task.entity.ts`) and to `create`/`update` in `task.service.ts` if the server stores it.
3. Add it to `toTaskFormValues` and `EMPTY_TASK_FORM_VALUES`.
4. Add a `FormField` (or a `SegmentedControl`) in `TaskForm`, with `defaultValue`.
5. If the server can reject it on its own, add it to the fields mapped in `save-task-result.ts`, so its error shows under the field instead of in the alert.
6. Pick it in `useCreateTask` if create accepts it.
7. Extend `task-form.test.tsx` and the hook tests.
