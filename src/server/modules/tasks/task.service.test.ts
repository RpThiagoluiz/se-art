import { describe, expect, it } from "vitest";
import { createTaskInputSchema } from "@/shared/schemas/task.schema";
import { InMemoryTaskRepository } from "./in-memory-task.repository";
import { InvalidTaskCursorError, TaskNotFoundError } from "./task.errors";
import { createTaskService } from "./task.service";
import { makeTickingClock } from "./task.test-utils";

const MISSING_ID = "4f0c8f9e-2b7a-4a51-9d0e-6a3c2b1d7e8f";

function setup() {
  const repository = new InMemoryTaskRepository();
  const service = createTaskService({ repository, now: makeTickingClock() });
  // Inputs go through the shared schema, as they do behind the tRPC router.
  const create = (title: string, extra: Record<string, unknown> = {}) =>
    service.create(createTaskInputSchema.parse({ title, ...extra }));
  return { repository, service, create };
}

describe("taskService.create", () => {
  it("assigns id, creation date and the pending status", async () => {
    const { create } = setup();

    const task = await create("Write tests");

    expect(task).toMatchObject({
      title: "Write tests",
      description: null,
      status: "pending",
    });
    expect(task.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(task.createdAt).toBeInstanceOf(Date);
  });

  it("stores the task", async () => {
    const { service, create } = setup();

    const task = await create("Write tests", { description: "Service layer" });

    expect(await service.getById(task.id)).toEqual(task);
  });
});

describe("taskService.getById", () => {
  it("throws TaskNotFoundError for an unknown id", async () => {
    const { service } = setup();

    await expect(service.getById(MISSING_ID)).rejects.toThrow(
      TaskNotFoundError,
    );
  });
});

describe("taskService.list", () => {
  it("returns the newest tasks first", async () => {
    const { service, create } = setup();
    await create("First");
    await create("Second");
    await create("Third");

    const page = await service.list({ limit: 10 });

    expect(page.items.map((task) => task.title)).toEqual([
      "Third",
      "Second",
      "First",
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it("walks every page through nextCursor without gaps or repeats", async () => {
    const { service, create } = setup();
    for (let index = 1; index <= 5; index++) await create(`Task ${index}`);

    const first = await service.list({ limit: 2 });
    const second = await service.list({ limit: 2, cursor: first.nextCursor });
    const third = await service.list({ limit: 2, cursor: second.nextCursor });

    expect(
      [...first.items, ...second.items, ...third.items].map(
        (task) => task.title,
      ),
    ).toEqual(["Task 5", "Task 4", "Task 3", "Task 2", "Task 1"]);
    expect(first.nextCursor).not.toBeNull();
    expect(third.nextCursor).toBeNull();
  });

  it("does not skip tasks when the cursor task is deleted between pages", async () => {
    const { service, create } = setup();
    for (let index = 1; index <= 4; index++) await create(`Task ${index}`);

    const first = await service.list({ limit: 2 });
    await service.delete(first.items[1].id);
    const second = await service.list({ limit: 2, cursor: first.nextCursor });

    expect(second.items.map((task) => task.title)).toEqual([
      "Task 2",
      "Task 1",
    ]);
  });

  it("returns no next cursor when the last page is exactly full", async () => {
    const { service, create } = setup();
    await create("A");
    await create("B");

    expect((await service.list({ limit: 2 })).nextCursor).toBeNull();
  });

  it("rejects an invalid cursor", async () => {
    const { service } = setup();

    await expect(
      service.list({ limit: 10, cursor: "garbage" }),
    ).rejects.toThrow(InvalidTaskCursorError);
  });
});

describe("taskService.update", () => {
  it("changes only the fields that are sent", async () => {
    const { service, create } = setup();
    const task = await create("Draft", { description: "Keep me" });

    const updated = await service.update({ id: task.id, status: "completed" });

    expect(updated).toEqual({ ...task, status: "completed" });
    expect(await service.getById(task.id)).toEqual(updated);
  });

  it("clears the description when it is null", async () => {
    const { service, create } = setup();
    const task = await create("Draft", { description: "Remove me" });

    expect(
      (await service.update({ id: task.id, description: null })).description,
    ).toBeNull();
  });

  it("keeps id and createdAt", async () => {
    const { service, create } = setup();
    const task = await create("Draft");

    const updated = await service.update({ id: task.id, title: "Final" });

    expect(updated.id).toBe(task.id);
    expect(updated.createdAt).toEqual(task.createdAt);
  });

  it("throws TaskNotFoundError for an unknown id", async () => {
    const { service } = setup();

    await expect(
      service.update({ id: MISSING_ID, title: "Nope" }),
    ).rejects.toThrow(TaskNotFoundError);
  });
});

describe("taskService.delete", () => {
  it("removes the task and returns it", async () => {
    const { service, create } = setup();
    const task = await create("Temporary");

    expect(await service.delete(task.id)).toEqual(task);
    await expect(service.getById(task.id)).rejects.toThrow(TaskNotFoundError);
  });

  it("throws TaskNotFoundError for an unknown id", async () => {
    const { service } = setup();

    await expect(service.delete(MISSING_ID)).rejects.toThrow(TaskNotFoundError);
  });
});
