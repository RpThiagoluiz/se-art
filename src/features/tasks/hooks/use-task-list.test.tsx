import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InMemoryTaskRepository } from "@/server/modules/tasks/in-memory-task.repository";
import type { ListTasksParams } from "@/server/modules/tasks/task.repository";
import { buildSeedTasks } from "@/server/modules/tasks/task.seed";
import { createTRPCTestWrapper } from "@/trpc/test-utils";
import { useTaskList } from "./use-task-list";

class FailingNextPageRepository extends InMemoryTaskRepository {
  override list(params: ListTasksParams) {
    if (params.after) return Promise.reject(new Error("storage unavailable"));
    return super.list(params);
  }
}

class SlowNextPageRepository extends InMemoryTaskRepository {
  nextPageRequests = 0;
  private gate = Promise.withResolvers<void>();

  release() {
    this.gate.resolve();
  }

  override async list(params: ListTasksParams) {
    if (params.after) {
      this.nextPageRequests += 1;
      await this.gate.promise;
    }
    return super.list(params);
  }
}

async function setup(repository: InMemoryTaskRepository) {
  const { Wrapper } = createTRPCTestWrapper({ repository });
  const { result } = renderHook(() => useTaskList(), { wrapper: Wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());
  return result;
}

describe("useTaskList", () => {
  it("loads pages of 10, newest first, until there are no more", async () => {
    const result = await setup(new InMemoryTaskRepository(buildSeedTasks(25)));
    expect(result.current.tasks).toHaveLength(10);
    expect(result.current.hasMore).toBe(true);

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.tasks).toHaveLength(20));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.tasks).toHaveLength(25));

    expect(result.current.hasMore).toBe(false);
    expect(result.current.loadedPages).toBe(3);
    expect(new Set(result.current.tasks.map((task) => task.id)).size).toBe(25);
    expect(result.current.tasks[0].title).toBe("Review pull request #25");
  });

  it("keeps the loaded tasks and reports the failure when the next page fails", async () => {
    const result = await setup(
      new FailingNextPageRepository(buildSeedTasks(15)),
    );

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.loadMoreFailed).toBe(true));

    expect(result.current.tasks).toHaveLength(10);
    expect(result.current.isLoadingMore).toBe(false);
  });

  it("ignores extra calls while a page is loading", async () => {
    const repository = new SlowNextPageRepository(buildSeedTasks(25));
    const result = await setup(repository);

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.isLoadingMore).toBe(true));
    act(() => result.current.loadMore());
    repository.release();
    await waitFor(() => expect(result.current.tasks).toHaveLength(20));

    expect(repository.nextPageRequests).toBe(1);
  });
});
