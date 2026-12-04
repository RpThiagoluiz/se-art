import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState, type Ref } from "react";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/use-hydrated";
import { Card } from "@/components/ui/card";
import { IconButtonLink } from "@/components/ui/icon-button";
import { LocalDateTime } from "@/components/ui/local-date-time";
import type { Task } from "../types";
import { DeleteTaskButton } from "./delete-task-button";
import { TaskStatusPill } from "./task-status-pill";

export interface TaskCardProps {
  task: Task;
  titleRef?: Ref<HTMLAnchorElement>;
  onDeleted?: () => void;
}

export function TaskCard({ task, titleRef, onDeleted }: TaskCardProps) {
  const editHref = `/tasks/${task.id}/edit`;
  // Animates only cards mounted after hydration: docs/architecture/frontend.md#motion
  const hydrated = useHydrated();
  const [animateIn] = useState(hydrated);

  return (
    <Card
      as="article"
      className={cn(
        "flex flex-col gap-2",
        animateIn && "motion-safe:animate-card-in",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-base font-medium break-words text-foreground">
          <Link
            ref={titleRef}
            href={editHref}
            className="line-clamp-2 w-fit rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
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
          <DeleteTaskButton task={task} onDeleted={onDeleted} />
        </div>
      </div>
    </Card>
  );
}
