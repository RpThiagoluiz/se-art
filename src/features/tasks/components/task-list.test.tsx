import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Task } from "../types";
import { TaskList } from "./task-list";

const useTaskListMock = vi.hoisted(() => vi.fn<() => { tasks: Task[] }>());

vi.mock("../hooks/use-task-list", () => ({ useTaskList: useTaskListMock }));
vi.mock("../hooks/use-delete-task", () => ({
  useDeleteTask: () => ({
    deleteTask: vi.fn(),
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

function renderWithTasks(tasks: Task[]) {
  useTaskListMock.mockReturnValue({ tasks });
  render(<TaskList />);
}

beforeEach(() => {
  useTaskListMock.mockReset();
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

  it("shows when each task was created in machine-readable form", () => {
    const createdAt = new Date("2026-12-04T10:00:00.000Z");
    renderWithTasks([makeTask({ createdAt })]);

    expect(screen.getByRole("article").querySelector("time")).toHaveAttribute(
      "datetime",
      createdAt.toISOString(),
    );
  });
});
