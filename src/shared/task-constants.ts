export const TASK_TITLE_MAX_LENGTH = 120;
export const TASK_DESCRIPTION_MAX_LENGTH = 1000;
export const TASK_LIST_DEFAULT_LIMIT = 10;
export const TASK_LIST_MAX_LIMIT = 50;

export const TASK_STATUSES = ["pending", "in_progress", "completed"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const DEFAULT_TASK_STATUS = "pending" satisfies TaskStatus;
