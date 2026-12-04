"use client";

import { useCreateTask } from "../hooks/use-create-task";
import { TaskForm } from "./task-form";

export function CreateTaskForm() {
  const { createTask } = useCreateTask();

  return <TaskForm submitLabel="Create task" autoFocus onSubmit={createTask} />;
}
