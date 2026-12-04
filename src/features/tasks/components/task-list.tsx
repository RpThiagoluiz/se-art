"use client";

import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useTaskList } from "../hooks/use-task-list";
import { NewTaskLink } from "./new-task-link";
import { TaskCard } from "./task-card";

export function TaskList() {
  const { tasks } = useTaskList();

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No tasks yet"
        description="Create your first task to get started."
        action={<NewTaskLink />}
      />
    );
  }

  return (
    <ul role="list" className="flex flex-col gap-3">
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskCard task={task} />
        </li>
      ))}
    </ul>
  );
}
