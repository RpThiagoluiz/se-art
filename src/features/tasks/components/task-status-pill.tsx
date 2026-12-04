import { StatusPill, type StatusPillTone } from "@/components/ui/status-pill";
import type { TaskStatus } from "@/shared/task-constants";
import { TASK_STATUS_LABELS } from "../task-status";

const TONES = {
  pending: "pending",
  in_progress: "in-progress",
  completed: "completed",
} as const satisfies Record<TaskStatus, StatusPillTone>;

export interface TaskStatusPillProps {
  status: TaskStatus;
  className?: string;
}

export function TaskStatusPill({ status, className }: TaskStatusPillProps) {
  return (
    <StatusPill tone={TONES[status]} className={className}>
      {TASK_STATUS_LABELS[status]}
    </StatusPill>
  );
}
