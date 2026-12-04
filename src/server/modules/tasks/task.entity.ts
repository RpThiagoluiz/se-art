import type { TaskStatus } from "@/shared/schemas/task.schema";

// Field names are in English; docs/adr/0006-english-names-for-the-task-model.md maps them to the statement
// (titulo → title, descricao → description, dataCriacao → createdAt).
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  createdAt: Date;
}

export interface TaskPage {
  items: Task[];
  nextCursor: string | null;
}
