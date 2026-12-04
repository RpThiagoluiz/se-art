import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeleteTaskOutcome } from "../hooks/use-delete-task";
import { DeleteTaskButton } from "./delete-task-button";

const hook = vi.hoisted(() => ({
  deleteTask: vi.fn<(id: string) => Promise<DeleteTaskOutcome>>(),
  reset: vi.fn(),
  isPending: false,
  errorMessage: null as string | null,
}));

vi.mock("../hooks/use-delete-task", () => ({ useDeleteTask: () => hook }));

const TASK = {
  id: "4f0c8f9e-2b7a-4a51-9d0e-6a3c2b1d7e8f",
  title: "Write release notes",
};

function renderButton() {
  render(<DeleteTaskButton task={TASK} />);
  return screen.getByRole("button", { name: 'Delete "Write release notes"' });
}

async function openDialog() {
  await userEvent.click(renderButton());
  return screen.getByRole("dialog", { name: 'Delete "Write release notes"?' });
}

beforeEach(() => {
  hook.deleteTask.mockReset();
  hook.reset.mockReset();
  hook.isPending = false;
  hook.errorMessage = null;
});

describe("DeleteTaskButton", () => {
  it("asks for confirmation before deleting", async () => {
    const dialog = await openDialog();

    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription("This can't be undone.");
    expect(hook.deleteTask).not.toHaveBeenCalled();
  });

  it("clears a previous error when the dialog opens", async () => {
    await openDialog();

    expect(hook.reset).toHaveBeenCalledOnce();
  });

  it("closes without deleting on Cancel", async () => {
    const dialog = await openDialog();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(dialog).not.toHaveAttribute("open");
    expect(hook.deleteTask).not.toHaveBeenCalled();
  });

  it.each<DeleteTaskOutcome>(["deleted", "already-deleted"])(
    "closes after the outcome %s",
    async (outcome) => {
      hook.deleteTask.mockResolvedValue(outcome);
      const dialog = await openDialog();

      await userEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect(hook.deleteTask).toHaveBeenCalledWith(TASK.id);
      expect(dialog).not.toHaveAttribute("open");
    },
  );

  it("stays open when the delete fails, so the user can retry or cancel", async () => {
    hook.deleteTask.mockResolvedValue("failed");
    const dialog = await openDialog();

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(dialog).toHaveAttribute("open");
  });

  it("shows the error inside the dialog", async () => {
    hook.errorMessage = "Too many changes in a short time. Try again in 30 s.";
    await openDialog();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Too many changes in a short time. Try again in 30 s.",
    );
  });

  it("shows progress and blocks a second action while deleting", async () => {
    hook.isPending = true;
    await openDialog();

    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });
});
