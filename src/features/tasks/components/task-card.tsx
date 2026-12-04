import { Pencil } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { IconButtonLink } from "@/components/ui/icon-button";
import { LocalDateTime } from "@/components/ui/local-date-time";
import type { Task } from "../types";
import { DeleteTaskButton } from "./delete-task-button";
import { TaskStatusPill } from "./task-status-pill";

export interface TaskCardProps {
  task: Task;
}

export function TaskCard({ task }: TaskCardProps) {
  const editHref = `/tasks/${task.id}/edit`;

  return (
    <Card as="article" className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <h2 className="line-clamp-2 text-base font-medium break-words text-foreground">
          <Link
            href={editHref}
            className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
          >
            {task.title}
          </Link>
        </h2>
        <TaskStatusPill status={task.status} className="shrink-0" />
      </div>

      {task.description && (
        <p className="line-clamp-2 text-sm break-words text-muted">
          {task.description}
        </p>
      )}

      <div className="-mr-2 -mb-2 flex items-center justify-between gap-3">
        <LocalDateTime date={task.createdAt} className="text-xs text-muted" />
        <div className="flex items-center gap-1">
          <IconButtonLink
            href={editHref}
            icon={Pencil}
            label={`Edit "${task.title}"`}
          />
          <DeleteTaskButton task={task} />
        </div>
      </div>
    </Card>
  );
}
