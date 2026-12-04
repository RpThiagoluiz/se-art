"use client";

import { useTask } from "../hooks/use-task";
import { useUpdateTask } from "../hooks/use-update-task";
import { toTaskFormValues } from "../task-form-values";
import { TaskForm } from "./task-form";

export interface EditTaskFormProps {
  id: string;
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
