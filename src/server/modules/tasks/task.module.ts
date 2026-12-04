import "server-only";
import { env } from "@/config/env";
import { InMemoryTaskRepository } from "./in-memory-task.repository";
import type { TaskRepository } from "./task.repository";
import { buildSeedTasks, SEED_TASK_COUNT } from "./task.seed";
import { createTaskService, type TaskService } from "./task.service";

// One store per process: docs/adr/0008-in-memory-repository-behind-an-interface.md
// Wires the task module. The repository lives on `globalThis` because Next.js may load
// this file once per bundle (API route handler, Server Components) and again on every
// HMR update. Module scope is not process scope, and all of them must share one store.
const globalStore = globalThis as typeof globalThis & {
  __taskRepository?: TaskRepository;
};

function createRepository(): TaskRepository {
  const seed = env.SEED_TASKS ? buildSeedTasks(SEED_TASK_COUNT) : [];
  return new InMemoryTaskRepository(seed);
}

export function getTaskRepository(): TaskRepository {
  globalStore.__taskRepository ??= createRepository();
  return globalStore.__taskRepository;
}

export function getTaskService(): TaskService {
  return createTaskService({ repository: getTaskRepository() });
}
