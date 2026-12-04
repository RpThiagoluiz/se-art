import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeleteTaskOutcome } from "../hooks/use-delete-task";
import type { Task } from "../types";
import { TaskList } from "./task-list";

type TaskListState = ReturnType<
  typeof import("../hooks/use-task-list").useTaskList
>;

const useTaskListMock = vi.hoisted(() => vi.fn<() => TaskListState>());
const deleteTaskMock = vi.hoisted(() =>
  vi.fn<(id: string) => Promise<DeleteTaskOutcome>>(),
);

vi.mock("../hooks/use-task-list", () => ({ useTaskList: useTaskListMock }));
vi.mock("../hooks/use-delete-task", () => ({
  useDeleteTask: () => ({
    deleteTask: deleteTaskMock,
    isPending: false,
    errorMessage: null,
    reset: vi.fn(),
  }),
}));

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    title: "Write release notes",
    description: null,
    status: "pending",
    createdAt: new Date(),
    ...overrides,
  };
}

function showTasks(tasks: Task[], state: Partial<TaskListState> = {}) {
  useTaskListMock.mockReturnValue({
    tasks,
    loadedPages: 1,
    hasMore: false,
    isLoadingMore: false,
    loadMoreFailed: false,
    loadMore: vi.fn(),
    ...state,
  });
}

function renderWithTasks(tasks: Task[], state: Partial<TaskListState> = {}) {
  showTasks(tasks, state);
  return render(<TaskList />);
}

async function confirmDelete(title: string) {
  await userEvent.click(
    screen.getByRole("button", { name: `Delete "${title}"` }),
  );
  const dialog = screen.getByRole("dialog", { name: `Delete "${title}"?` });
  await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
  return dialog;
}

beforeEach(() => {
  useTaskListMock.mockReset();
  deleteTaskMock.mockReset();
});

describe("TaskList", () => {
  it("shows an empty state that leads to creating a task", () => {
    renderWithTasks([]);

    expect(screen.getByRole("heading", { name: "No tasks yet" })).toBeVisible();
    expect(screen.getByRole("link", { name: "New task" })).toHaveAttribute(
      "href",
      "/tasks/new",
    );
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("renders one list item per task, in the order received", () => {
    renderWithTasks([
      makeTask({ title: "Newest" }),
      makeTask({ title: "Older" }),
    ]);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(
      items.map((item) => within(item).getByRole("heading").textContent),
    ).toEqual(["Newest", "Older"]);
  });

  it("shows the status as text, not only as a color", () => {
    renderWithTasks([makeTask({ status: "in_progress" })]);

    expect(screen.getByText("In progress")).toBeVisible();
  });

  it("shows the description only when there is one", () => {
    renderWithTasks([
      makeTask({ title: "With notes", description: "Ship on Friday" }),
      makeTask({ title: "Without notes", description: null }),
    ]);

    const [withNotes, withoutNotes] = screen.getAllByRole("article");
    expect(within(withNotes).getByText("Ship on Friday")).toBeVisible();
    expect(
      within(withoutNotes).queryByRole("paragraph"),
    ).not.toBeInTheDocument();
  });

  it("links the title and a labeled edit button to the edit page", () => {
    const task = makeTask({ title: "Plan sprint" });
    renderWithTasks([task]);

    const editHref = `/tasks/${task.id}/edit`;
    expect(screen.getByRole("link", { name: "Plan sprint" })).toHaveAttribute(
      "href",
      editHref,
    );
    expect(
      screen.getByRole("link", { name: 'Edit "Plan sprint"' }),
    ).toHaveAttribute("href", editHref);
  });

  it("marks the list busy while the next page loads", () => {
    renderWithTasks([makeTask()], { hasMore: true, isLoadingMore: true });

    expect(screen.getByRole("list")).toHaveAttribute("aria-busy", "true");
  });

  it("does not show an end message when every task fits on one page", () => {
    renderWithTasks([makeTask()], { hasMore: false, loadedPages: 1 });

    expect(screen.queryByText("You're all caught up")).not.toBeInTheDocument();
  });

  it("shows the end message after loading several pages", () => {
    renderWithTasks([makeTask()], { hasMore: false, loadedPages: 3 });

    expect(screen.getByText("You're all caught up")).toBeVisible();
  });

  describe("focus after a delete", () => {
    const first = makeTask({ title: "First" });
    const second = makeTask({ title: "Second" });
    const third = makeTask({ title: "Third" });

    it("moves to the next card once the deleted one is gone", async () => {
      deleteTaskMock.mockResolvedValue("deleted");
      const { rerender } = renderWithTasks([first, second, third]);

      await confirmDelete("Second");
      showTasks([first, third]);
      rerender(<TaskList />);

      expect(screen.getByRole("link", { name: "Third" })).toHaveFocus();
    });

    it("moves to the previous card when the last one was deleted", async () => {
      deleteTaskMock.mockResolvedValue("deleted");
      const { rerender } = renderWithTasks([first, second, third]);

      await confirmDelete("Third");
      showTasks([first, second]);
      rerender(<TaskList />);

      expect(screen.getByRole("link", { name: "Second" })).toHaveFocus();
    });

    it("works when the list refreshed before the delete finished", async () => {
      const { rerender } = renderWithTasks([first, second, third]);
      deleteTaskMock.mockImplementation(async () => {
        showTasks([first, third]);
        rerender(<TaskList />);
        return "already-deleted";
      });

      await confirmDelete("Second");

      expect(screen.getByRole("link", { name: "Third" })).toHaveFocus();
    });

    it("moves to the empty state's New task link when no task is left", async () => {
      deleteTaskMock.mockResolvedValue("deleted");
      const { rerender } = renderWithTasks([first]);

      await confirmDelete("First");
      showTasks([]);
      rerender(<TaskList />);

      expect(screen.getByRole("link", { name: "New task" })).toHaveFocus();
    });

    it("leaves focus alone when the delete failed", async () => {
      deleteTaskMock.mockResolvedValue("failed");
      renderWithTasks([first, second]);

      const dialog = await confirmDelete("First");

      expect(screen.getByRole("link", { name: "Second" })).not.toHaveFocus();
      expect(dialog).toHaveAttribute("open");
    });
  });

  it("shows when each task was created in machine-readable form", () => {
    const createdAt = new Date("2026-12-04T10:00:00.000Z");
    renderWithTasks([makeTask({ createdAt })]);

    expect(screen.getByRole("article").querySelector("time")).toHaveAttribute(
      "datetime",
      createdAt.toISOString(),
    );
  });
});
