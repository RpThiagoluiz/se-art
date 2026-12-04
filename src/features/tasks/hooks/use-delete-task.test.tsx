import { act, renderHook, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryTaskRepository } from "@/server/modules/tasks/in-memory-task.repository";
import type { ListTasksParams } from "@/server/modules/tasks/task.repository";
import { buildSeedTasks } from "@/server/modules/tasks/task.seed";
import { makeTask } from "@/server/modules/tasks/task.test-utils";
import { createTRPCTestWrapper } from "@/trpc/test-utils";
import { useDeleteTask } from "./use-delete-task";
import { useTaskList } from "./use-task-list";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() },
}));

class GatedRefreshRepository extends InMemoryTaskRepository {
  heldRequests = 0;
  private gate: PromiseWithResolvers<void> | null = null;

  holdNextFirstPage() {
    this.gate = Promise.withResolvers<void>();
  }

  release() {
    this.gate?.resolve();
    this.gate = null;
  }

  override async list(params: ListTasksParams) {
    const gate = this.gate;
    if (!params.after && gate) {
      this.heldRequests += 1;
      await gate.promise;
    }
    return super.list(params);
  }
}

beforeEach(() => {
  vi.mocked(toast.success).mockReset();
  vi.mocked(toast.info).mockReset();
});

async function setup(
  options: Parameters<typeof createTRPCTestWrapper>[0] = {},
) {
  const { Wrapper } = createTRPCTestWrapper(options);
  const { result } = renderHook(
    () => ({ list: useTaskList(), remove: useDeleteTask() }),
    {
      wrapper: Wrapper,
    },
  );
  await waitFor(() => expect(result.current).not.toBeNull());
  return result;
}

describe("useDeleteTask", () => {
  it("deletes the task, refreshes the list and confirms with a toast", async () => {
    const task = makeTask({ title: "Remove me" });
    const keep = makeTask({
      title: "Keep me",
      createdAt: new Date(task.createdAt.getTime() - 1000),
    });
    const result = await setup({
      repository: new InMemoryTaskRepository([task, keep]),
    });
    expect(result.current.list.tasks.map((t) => t.title)).toEqual([
      "Remove me",
      "Keep me",
    ]);

    let outcome;
    await act(async () => {
      outcome = await result.current.remove.deleteTask(task.id);
    });

    expect(outcome).toBe("deleted");
    await waitFor(() =>
      expect(result.current.list.tasks.map((t) => t.title)).toEqual([
        "Keep me",
      ]),
    );
    expect(toast.success).toHaveBeenCalledWith("Task deleted");
    expect(result.current.remove.errorMessage).toBeNull();
  });

  it("treats a task deleted elsewhere as gone: refreshes the list and says so", async () => {
    const task = makeTask();
    const repository = new InMemoryTaskRepository([task]);
    const result = await setup({ repository });
    await repository.delete(task.id);

    let outcome;
    await act(async () => {
      outcome = await result.current.remove.deleteTask(task.id);
    });

    expect(outcome).toBe("already-deleted");
    await waitFor(() => expect(result.current.list.tasks).toEqual([]));
    expect(toast.info).toHaveBeenCalledWith("This task was already deleted.");
    expect(result.current.remove.errorMessage).toBeNull();
  });

  it("does not bring a deleted task back when the next page is requested during the refresh", async () => {
    const repository = new GatedRefreshRepository(buildSeedTasks(25));
    const result = await setup({ repository });
    const deleted = result.current.list.tasks[9];
    const ids = () => result.current.list.tasks.map((task) => task.id);

    repository.holdNextFirstPage();
    let deleting: Promise<unknown> = Promise.resolve();
    act(() => {
      deleting = result.current.remove.deleteTask(deleted.id);
    });
    await waitFor(() => expect(repository.heldRequests).toBe(1));
    act(() => result.current.list.loadMore());
    repository.release();
    await act(async () => {
      await deleting;
    });

    await waitFor(() => expect(ids()).not.toContain(deleted.id));
    act(() => result.current.list.loadMore());
    await waitFor(() => expect(ids()).toHaveLength(20));
    expect(ids()).not.toContain(deleted.id);
  });

  it("reports other failures as a message for the dialog, without a toast", async () => {
    const task = makeTask();
    const result = await setup({
      repository: new InMemoryTaskRepository([task]),
      rateLimiter: {
        consume: () => ({ allowed: false, retryAfterMs: 30_000 }),
      },
    });

    let outcome;
    await act(async () => {
      outcome = await result.current.remove.deleteTask(task.id);
    });

    expect(outcome).toBe("failed");
    await waitFor(() =>
      expect(result.current.remove.errorMessage).toMatch(
        /^Too many changes in a short time/,
      ),
    );
    expect(result.current.list.tasks).toHaveLength(1);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });
});
