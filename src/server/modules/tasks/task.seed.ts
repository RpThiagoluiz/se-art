import { TASK_STATUSES } from "@/shared/schemas/task.schema";
import type { Task } from "./task.entity";

export const SEED_TASK_COUNT = 30;

const SEED_TITLES = [
  "Review pull request",
  "Write release notes",
  "Fix flaky checkout test",
  "Update dependencies",
  "Plan sprint backlog",
  "Prepare demo for stakeholders",
] as const;

const SEED_INTERVAL_MS = 60_000;

/**
 * Demo data, loaded only when `SEED_TASKS=true`, so the list and infinite scroll can be
 * tried without creating tasks by hand. Tasks are one minute apart, newest first.
 */
export function buildSeedTasks(count: number, now: Date = new Date()): Task[] {
  return Array.from({ length: count }, (_, index) => ({
    id: crypto.randomUUID(),
    title: `${SEED_TITLES[index % SEED_TITLES.length]} #${count - index}`,
    description: index % 2 === 0 ? "Sample task created by SEED_TASKS." : null,
    status: TASK_STATUSES[index % TASK_STATUSES.length],
    createdAt: new Date(now.getTime() - index * SEED_INTERVAL_MS),
  }));
}
