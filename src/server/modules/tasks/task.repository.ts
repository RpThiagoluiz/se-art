import type { Task } from "./task.entity";

/** Position in the list order (newest first, `id` as tiebreaker). */
export interface TaskCursor {
  createdAt: Date;
  id: string;
}

export interface ListTasksParams {
  limit: number;
  /** Return only tasks that come after this position. */
  after?: TaskCursor;
}

// Repository behind an interface: docs/adr/0008-in-memory-repository-behind-an-interface.md
// The port between use cases and storage. Async on purpose: a database implementation
// can replace the in-memory one without changing the service.
export interface TaskRepository {
  /** Tasks ordered by `createdAt` descending, then `id` descending. */
  list(params: ListTasksParams): Promise<Task[]>;
  findById(id: string): Promise<Task | null>;
  insert(task: Task): Promise<void>;
  /** Replaces a stored task. Returns `false` when it does not exist. */
  update(task: Task): Promise<boolean>;
  /** Returns `false` when the task does not exist. */
  delete(id: string): Promise<boolean>;
}
