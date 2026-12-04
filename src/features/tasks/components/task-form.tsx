"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Textarea } from "@/components/ui/textarea";
import { taskFormSchema } from "@/shared/schemas/task.schema";
import {
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_STATUSES,
} from "@/shared/task-constants";
import type { SaveTaskResult, TaskFormField } from "../save-task-result";
import {
  EMPTY_TASK_FORM_VALUES,
  type TaskFormValues,
} from "../task-form-values";
import { TASK_STATUS_LABELS } from "../task-status";

// react-hook-form + Zod resolver: docs/adr/0021-react-hook-form.md; step by step: docs/frontend/forms.md
const STATUS_OPTIONS = TASK_STATUSES.map((value) => ({
  value,
  label: TASK_STATUS_LABELS[value],
}));

const NOT_FOUND_ERROR = "not-found";

export interface TaskFormProps {
  defaultValues?: TaskFormValues;
  submitLabel: string;
  autoFocus?: boolean;
  showStatus?: boolean;
  onSubmit: (values: TaskFormValues) => Promise<SaveTaskResult>;
}

export function TaskForm({
  defaultValues = EMPTY_TASK_FORM_VALUES,
  submitLabel,
  autoFocus = false,
  showStatus = false,
  onSubmit,
}: TaskFormProps) {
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
  const description = useWatch({ control, name: "description" }) ?? "";
  const isBusy = isSubmitting || isSubmitSuccessful;

  async function submit(values: TaskFormValues) {
    const result = await onSubmit(values);
    if (result.status === "saved") return;

    if (result.status === "not-found") {
      setError("root", {
        type: NOT_FOUND_ERROR,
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

  return (
    <Card className="p-5 sm:p-6">
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="flex flex-col gap-6"
      >
        {errors.root && (
          <Alert>
            {errors.root.message}
            {errors.root.type === NOT_FOUND_ERROR && (
              <>
                {" "}
                <Link
                  href="/tasks"
                  className="rounded-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
                >
                  Back to tasks
                </Link>
              </>
            )}
          </Alert>
        )}

        <FormField label="Title" error={errors.title?.message}>
          {(field) => (
            <Input
              {...field}
              {...register("title")}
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
          count={{
            value: description.length,
            max: TASK_DESCRIPTION_MAX_LENGTH,
          }}
        >
          {(field) => (
            <Textarea
              {...field}
              {...register("description")}
              defaultValue={defaultValues.description}
              readOnly={isBusy}
            />
          )}
        </FormField>

        {showStatus && (
          <SegmentedControl
            legend="Status"
            options={STATUS_OPTIONS}
            defaultValue={defaultValues.status}
            disabled={isBusy}
            {...register("status")}
          />
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <ButtonLink href="/tasks" variant="secondary">
            Cancel
          </ButtonLink>
          <Button type="submit" isLoading={isBusy}>
            {isBusy ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
