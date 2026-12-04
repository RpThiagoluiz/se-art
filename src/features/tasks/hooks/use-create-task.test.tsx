import { act, renderHook, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTRPCTestWrapper } from "@/trpc/test-utils";
import type { SaveTaskResult } from "../save-task-result";
import { useCreateTask } from "./use-create-task";
import { useTaskList } from "./use-task-list";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

beforeEach(() => {
  router.push.mockReset();
  vi.mocked(toast.success).mockReset();
});

async function setup(
  options: Parameters<typeof createTRPCTestWrapper>[0] = {},
) {
  const { Wrapper } = createTRPCTestWrapper(options);
  const { result } = renderHook(
    () => ({ list: useTaskList(), create: useCreateTask() }),
    { wrapper: Wrapper },
  );
  await waitFor(() => expect(result.current).not.toBeNull());
  return result;
}

describe("useCreateTask", () => {
  it("creates a pending task, refreshes the list, confirms and returns to the list", async () => {
    const result = await setup();

    let outcome: SaveTaskResult | undefined;
    await act(async () => {
      outcome = await result.current.create.createTask({
        title: "  Write release notes ",
        description: "",
      });
    });

    expect(outcome).toEqual({ status: "saved" });
    await waitFor(() =>
      expect(result.current.list.tasks).toMatchObject([
        {
          title: "Write release notes",
          description: null,
          status: "pending",
        },
      ]),
    );
    expect(toast.success).toHaveBeenCalledWith("Task created");
    expect(router.push).toHaveBeenCalledWith("/tasks");
  });

  it("never sends a status, so the server always creates the task as pending", async () => {
    const result = await setup();

    let outcome: SaveTaskResult | undefined;
    await act(async () => {
      outcome = await result.current.create.createTask({
        title: "Write release notes",
        description: "",
        status: "completed",
      });
    });

    expect(outcome).toEqual({ status: "saved" });
    await waitFor(() =>
      expect(result.current.list.tasks).toMatchObject([{ status: "pending" }]),
    );
  });

  it("returns the server's validation errors by field, and stays on the page", async () => {
    const result = await setup();

    let outcome: SaveTaskResult | undefined;
    await act(async () => {
      outcome = await result.current.create.createTask({
        title: "   ",
        description: "",
      });
    });

    expect(outcome).toEqual({
      status: "failed",
      message: "Title is required",
      fieldErrors: { title: "Title is required" },
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("returns other failures as a message for the form", async () => {
    const result = await setup({
      rateLimiter: {
        consume: () => ({ allowed: false, retryAfterMs: 30_000 }),
      },
    });

    let outcome: SaveTaskResult | undefined;
    await act(async () => {
      outcome = await result.current.create.createTask({
        title: "Write release notes",
        description: "",
      });
    });

    expect(outcome).toEqual({
      status: "failed",
      message: expect.stringMatching(/^Too many changes in a short time/),
      fieldErrors: {},
    });
    expect(result.current.list.tasks).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
  });
});
