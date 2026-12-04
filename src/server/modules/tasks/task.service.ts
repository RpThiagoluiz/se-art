import type {
  CreateTaskInput,
  ListTasksInput,
  UpdateTaskInput,
} from "@/shared/schemas/task.schema";
import { DEFAULT_TASK_STATUS } from "@/shared/task-constants";
import { decodeTaskCursor, encodeTaskCursor } from "./task-cursor";
import type { Task, TaskPage } from "./task.entity";
import { TaskNotFoundError } from "./task.errors";
import type { TaskRepository } from "./task.repository";

export interface TaskServiceDeps {
  repository: TaskRepository;
  /** Injected so tests control time and ordering. */
  now?: () => Date;
  generateId?: () => string;
}

// Use cases for tasks. Inputs are already validated by the shared schemas at the
// transport boundary, so this layer only enforces rules that need stored state.
export function createTaskService({
  repository,
  now = () => new Date(),
  generateId = () => crypto.randomUUID(),
}: TaskServiceDeps) {
  async function getById(id: string): Promise<Task> {
    const task = await repository.findById(id);
    if (!task) throw new TaskNotFoundError(id);
    return task;
  }

  async function list({ limit, cursor }: ListTasksInput): Promise<TaskPage> {
    const after = cursor ? decodeTaskCursor(cursor) : undefined;
    // One extra item tells whether another page exists without a count query.
    const items = await repository.list({ limit: limit + 1, after });
    const hasMore = items.length > limit;
    const page = hasMore ? items.slice(0, limit) : items;
    const last = page.at(-1);

    return {
      items: page,
      nextCursor: hasMore && last ? encodeTaskCursor(last) : null,
    };
  }

  async function create(input: CreateTaskInput): Promise<Task> {
    const task: Task = {
      id: generateId(),
      title: input.title,
      description: input.description,
      status: DEFAULT_TASK_STATUS,
      createdAt: now(),
    };
    await repository.insert(task);
    return task;
  }

  async function update({ id, ...changes }: UpdateTaskInput): Promise<Task> {
    const current = await getById(id);
    const updated: Task = {
      ...current,
      title: changes.title ?? current.title,
      // `null` clears the description; `undefined` keeps it.
      description:
        changes.description === undefined
          ? current.description
          : changes.description,
      status: changes.status ?? current.status,
    };

    // The task can disappear between the read and the write.
    if (!(await repository.update(updated))) throw new TaskNotFoundError(id);
    return updated;
  }

  /** Returns the deleted task, so the caller can show which one was removed. */
  async function remove(id: string): Promise<Task> {
    const task = await getById(id);
    if (!(await repository.delete(id))) throw new TaskNotFoundError(id);
    return task;
  }

  return { list, getById, create, update, delete: remove };
}

export type TaskService = ReturnType<typeof createTaskService>;
