import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function useTask(id: string) {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.task.getById.queryOptions({ id })).data;
}
