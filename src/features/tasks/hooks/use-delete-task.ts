import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, hasErrorCode } from "@/lib/get-error-message";
import { useTRPC } from "@/trpc/client";

export type DeleteTaskOutcome = "deleted" | "already-deleted" | "failed";

const DELETE_FAILED_MESSAGE = "Couldn't delete the task. Try again.";

export function useDeleteTask() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const refreshList = () =>
    queryClient.invalidateQueries(trpc.task.list.pathFilter());

  const mutation = useMutation(
    trpc.task.delete.mutationOptions({
      onSuccess: refreshList,
      onError: (error) =>
        hasErrorCode(error, "NOT_FOUND") ? refreshList() : undefined,
    }),
  );

  async function deleteTask(id: string): Promise<DeleteTaskOutcome> {
    try {
      await mutation.mutateAsync({ id });
      toast.success("Task deleted");
      return "deleted";
    } catch (error) {
      if (!hasErrorCode(error, "NOT_FOUND")) return "failed";
      toast.info("This task was already deleted.");
      return "already-deleted";
    }
  }

  const errorMessage =
    mutation.error && !hasErrorCode(mutation.error, "NOT_FOUND")
      ? getErrorMessage(mutation.error, DELETE_FAILED_MESSAGE)
      : null;

  return {
    deleteTask,
    isPending: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
