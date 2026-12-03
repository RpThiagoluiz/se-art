import type { Task } from "./task.entity";

const BASE_TIME = Date.parse("2026-01-01T12:00:00.000Z");

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    title: "Sample task",
    description: null,
    status: "pending",
    createdAt: new Date(BASE_TIME),
    ...overrides,
  };
}

/** A clock that moves forward one second on every call, so creation order is predictable. */
export function makeTickingClock(start = BASE_TIME) {
  let current = start;
  return () => new Date((current += 1000));
}
