import { act, renderHook, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryTaskRepository } from "@/server/modules/tasks/in-memory-task.repository";
import { makeTask } from "@/server/modules/tasks/task.test-utils";
import { createTRPCTestWrapper } from "@/trpc/test-utils";
import type { SaveTaskResult } from "../save-task-result";
import { useTask } from "./use-task";
import { useTaskList } from "./use-task-list";
import { useUpdateTask } from "./use-update-task";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

beforeEach(() => {
  router.push.mockReset();
  vi.mocked(toast.success).mockReset();
});

async function setup(repository: InMemoryTaskRepository, id: string) {
  const { Wrapper } = createTRPCTestWrapper({ repository });
  const { result } = renderHook(
    () => ({
      task: useTask(id),
      list: useTaskList(),
      update: useUpdateTask(id),
    }),
    { wrapper: Wrapper },
  );
  await waitFor(() => expect(result.current).not.toBeNull());
  return result;
}

describe("useUpdateTask", () => {
  it("saves the changes, refreshes the task and the list, confirms and returns to the list", async () => {
    const task = makeTask({ title: "Draft", description: "Old notes" });
    const result = await setup(new InMemoryTaskRepository([task]), task.id);
    expect(result.current.task.title).toBe("Draft");

    let outcome: SaveTaskResult | undefined;
    await act(async () => {
      outcome = await result.current.update.updateTask({
        title: "Final",
        description: "",
        status: "completed",
      });
    });

    expect(outcome).toEqual({ status: "saved" });
    await waitFor(() =>
      expect(result.current.task).toMatchObject({
        title: "Final",
        description: null,
        status: "completed",
      }),
    );
    expect(result.current.list.tasks).toMatchObject([{ title: "Final" }]);
    expect(toast.success).toHaveBeenCalledWith("Changes saved");
    expect(router.push).toHaveBeenCalledWith("/tasks");
  });

  it("reports a task deleted elsewhere as not found and refreshes the list", async () => {
    const task = makeTask();
    const repository = new InMemoryTaskRepository([task]);
    const result = await setup(repository, task.id);
    await repository.delete(task.id);

    let outcome: SaveTaskResult | undefined;
    await act(async () => {
      outcome = await result.current.update.updateTask({
        title: "Too late",
        description: "",
        status: "pending",
      });
    });

    expect(outcome).toEqual({ status: "not-found" });
    await waitFor(() => expect(result.current.list.tasks).toEqual([]));
    expect(toast.success).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});
