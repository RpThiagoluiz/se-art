import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { toSaveTaskFailure, type SaveTaskResult } from "../save-task-result";
import type { TaskFormValues } from "../task-form-values";

const CREATE_FAILED_MESSAGE = "Couldn't create the task. Try again.";

export function useCreateTask() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();

  const mutation = useMutation(
    trpc.task.create.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(trpc.task.list.pathFilter()),
    }),
  );

  async function createTask({
    title,
    description,
  }: TaskFormValues): Promise<SaveTaskResult> {
    try {
      await mutation.mutateAsync({ title, description });
    } catch (error) {
      return toSaveTaskFailure(error, CREATE_FAILED_MESSAGE);
    }
    toast.success("Task created");
    router.push("/tasks");
    return { status: "saved" };
  }

  return { createTask };
}
