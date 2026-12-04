"use client";

import { ClipboardList } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { useTaskList } from "../hooks/use-task-list";
import { LoadMore } from "./load-more";
import { NewTaskLink } from "./new-task-link";
import { TaskCard } from "./task-card";
import { TaskListSkeleton } from "./task-list-skeleton";

interface PendingFocus {
  deletedId: string;
  nextId: string | null;
}

export function TaskList() {
  const {
    tasks,
    loadedPages,
    hasMore,
    isLoadingMore,
    loadMoreFailed,
    loadMore,
  } = useTaskList();

  const titleLinks = useRef(new Map<string, HTMLAnchorElement>());
  const emptyStateLink = useRef<HTMLAnchorElement>(null);
  const pendingFocus = useRef<PendingFocus | null>(null);

  // Focus after a delete: docs/architecture/frontend.md#deleting-a-task
  const focusAfterDelete = useCallback(() => {
    const pending = pendingFocus.current;
    if (!pending || titleLinks.current.has(pending.deletedId)) return;
    pendingFocus.current = null;
    const target = pending.nextId
      ? titleLinks.current.get(pending.nextId)
      : emptyStateLink.current;
    target?.focus();
  }, []);

  useEffect(focusAfterDelete, [tasks, focusAfterDelete]);

  function handleDeleted(deletedId: string) {
    const index = tasks.findIndex((task) => task.id === deletedId);
    const next = tasks[index + 1] ?? tasks[index - 1];
    pendingFocus.current = { deletedId, nextId: next?.id ?? null };
    focusAfterDelete();
  }

  function registerTitleLink(id: string) {
    return (link: HTMLAnchorElement | null) => {
      if (!link) return;
      titleLinks.current.set(id, link);
      return () => {
        titleLinks.current.delete(id);
      };
    };
  }

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No tasks yet"
        description="Create your first task to get started."
        action={<NewTaskLink ref={emptyStateLink} />}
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
            <TaskCard
              task={task}
              titleRef={registerTitleLink(task.id)}
              onDeleted={() => handleDeleted(task.id)}
            />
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
