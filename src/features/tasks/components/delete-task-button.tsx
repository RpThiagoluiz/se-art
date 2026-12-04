import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useDeleteTask } from "../hooks/use-delete-task";
import type { Task } from "../types";

export interface DeleteTaskButtonProps {
  task: Pick<Task, "id" | "title">;
}

export function DeleteTaskButton({ task }: DeleteTaskButtonProps) {
  const [open, setOpen] = useState(false);
  const { deleteTask, isPending, errorMessage, reset } = useDeleteTask();

  function openDialog() {
    reset();
    setOpen(true);
  }

  async function confirmDelete() {
    const outcome = await deleteTask(task.id);
    if (outcome !== "failed") setOpen(false);
  }

  return (
    <>
      <IconButton
        icon={Trash2}
        label={`Delete "${task.title}"`}
        tone="danger"
        onClick={openDialog}
      />
      <ConfirmDialog
        open={open}
        title={`Delete "${task.title}"?`}
        description="This can't be undone."
        confirmLabel="Delete"
        isPending={isPending}
        error={errorMessage}
        onConfirm={confirmDelete}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
