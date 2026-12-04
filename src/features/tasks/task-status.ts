import type { TaskStatus } from "@/shared/task-constants";

export const TASK_STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
} as const satisfies Record<TaskStatus, string>;
