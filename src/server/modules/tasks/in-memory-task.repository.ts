import type { Task } from "./task.entity";
import type {
  ListTasksParams,
  TaskCursor,
  TaskRepository,
} from "./task.repository";

/** Newest first; `id` breaks ties so the order is total and pagination is stable. */
function compareTasks(a: TaskCursor, b: TaskCursor): number {
  const byDate = b.createdAt.getTime() - a.createdAt.getTime();
  if (byDate !== 0) return byDate;
  if (a.id === b.id) return 0;
  return a.id < b.id ? 1 : -1;
}

export class InMemoryTaskRepository implements TaskRepository {
  private readonly tasks = new Map<string, Task>();

  constructor(initialTasks: readonly Task[] = []) {
    for (const task of initialTasks) this.tasks.set(task.id, copy(task));
  }

  async list({ limit, after }: ListTasksParams): Promise<Task[]> {
    // Filtering by position (not by index) keeps pages correct when a task
    // is deleted between two page requests.
    return [...this.tasks.values()]
      .sort(compareTasks)
      .filter((task) => !after || compareTasks(after, task) < 0)
      .slice(0, limit)
      .map(copy);
  }

  async findById(id: string): Promise<Task | null> {
    const task = this.tasks.get(id);
    return task ? copy(task) : null;
  }

  async insert(task: Task): Promise<void> {
    this.tasks.set(task.id, copy(task));
  }

  async update(task: Task): Promise<boolean> {
    if (!this.tasks.has(task.id)) return false;
    this.tasks.set(task.id, copy(task));
    return true;
  }

  async delete(id: string): Promise<boolean> {
    return this.tasks.delete(id);
  }
}

// Callers get and give copies, so nobody can change stored state by holding a reference.
function copy(task: Task): Task {
  return structuredClone(task);
}
