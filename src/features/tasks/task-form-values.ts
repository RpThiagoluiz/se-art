import type { z } from "zod";
import type { taskFormSchema } from "@/shared/schemas/task.schema";
import type { Task } from "./types";

export type TaskFormValues = z.input<typeof taskFormSchema>;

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
