import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { TaskList } from "@/features/tasks/components/task-list";
import { TasksPageHeader } from "@/features/tasks/components/tasks-page-header";
import {
  getNextTaskPageParam,
  TASK_LIST_INPUT,
} from "@/features/tasks/task-list-query";
import { getQueryClient, HydrateClient, trpc } from "@/trpc/server";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage() {
  await getQueryClient().fetchInfiniteQuery(
    trpc.task.list.infiniteQueryOptions(TASK_LIST_INPUT, {
      getNextPageParam: getNextTaskPageParam,
    }),
  );

  return (
    <PageContainer>
      <TasksPageHeader />
      <HydrateClient>
        <TaskList />
      </HydrateClient>
    </PageContainer>
  );
}
