import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { getNextTaskPageParam, TASK_LIST_INPUT } from "../task-list-query";

export function useTaskList() {
  const trpc = useTRPC();
  const query = useSuspenseInfiniteQuery(
    trpc.task.list.infiniteQueryOptions(TASK_LIST_INPUT, {
      getNextPageParam: getNextTaskPageParam,
    }),
  );

  return { tasks: query.data.pages.flatMap((page) => page.items) };
}
