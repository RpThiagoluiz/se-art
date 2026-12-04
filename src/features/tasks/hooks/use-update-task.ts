import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { hasErrorCode } from "@/lib/get-error-message";
import { useTRPC } from "@/trpc/client";
import { toSaveTaskFailure, type SaveTaskResult } from "../save-task-result";
import type { TaskFormValues } from "../task-form-values";

const UPDATE_FAILED_MESSAGE = "Couldn't save the changes. Try again.";

export function useUpdateTask(id: string) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();

  const refreshList = () =>
    queryClient.invalidateQueries(trpc.task.list.pathFilter());

  const mutation = useMutation(
    trpc.task.update.mutationOptions({
      onSuccess: (task) => {
        queryClient.setQueryData(
          trpc.task.getById.queryKey({ id: task.id }),
          task,
        );
        return refreshList();
      },
      onError: (error) =>
        hasErrorCode(error, "NOT_FOUND") ? refreshList() : undefined,
    }),
  );

  async function updateTask(values: TaskFormValues): Promise<SaveTaskResult> {
    try {
      await mutation.mutateAsync({ id, ...values });
    } catch (error) {
      return toSaveTaskFailure(error, UPDATE_FAILED_MESSAGE);
    }
    toast.success("Changes saved");
    router.push("/tasks");
    return { status: "saved" };
  }

  return { updateTask };
}
