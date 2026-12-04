import { TASK_LIST_DEFAULT_LIMIT } from "@/shared/task-constants";
import type { TaskPage } from "./types";

export const TASK_LIST_INPUT = { limit: TASK_LIST_DEFAULT_LIMIT };

export function getNextTaskPageParam(lastPage: TaskPage) {
  return lastPage.nextCursor;
}
