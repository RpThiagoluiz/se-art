"use client";

import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useTaskList } from "../hooks/use-task-list";
import { LoadMore } from "./load-more";
import { NewTaskLink } from "./new-task-link";
import { TaskCard } from "./task-card";
import { TaskListSkeleton } from "./task-list-skeleton";

export function TaskList() {
  const {
    tasks,
    loadedPages,
    hasMore,
    isLoadingMore,
    loadMoreFailed,
    loadMore,
  } = useTaskList();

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
    <div className="flex flex-col gap-3">
      <ul
        role="list"
        aria-busy={isLoadingMore || undefined}
        className="flex flex-col gap-3"
      >
        {tasks.map((task) => (
          <li key={task.id}>
            <TaskCard task={task} />
          </li>
        ))}
      </ul>
      {isLoadingMore && <TaskListSkeleton count={2} />}
      <LoadMore
        hasMore={hasMore}
        isLoading={isLoadingMore}
        failed={loadMoreFailed}
        showEnd={!hasMore && loadedPages > 1}
        onLoadMore={loadMore}
      />
    </div>
  );
}
