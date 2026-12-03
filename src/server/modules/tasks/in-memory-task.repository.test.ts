import { describe, expect, it } from "vitest";
import { InMemoryTaskRepository } from "./in-memory-task.repository";
import { makeTask } from "./task.test-utils";

describe("InMemoryTaskRepository", () => {
  it("returns copies, so callers cannot change stored tasks by reference", async () => {
    const task = makeTask({ title: "Original" });
    const repository = new InMemoryTaskRepository([task]);

    const found = await repository.findById(task.id);
    found!.title = "Changed outside";
    task.title = "Changed at the source";

    expect((await repository.findById(task.id))?.title).toBe("Original");
  });

  it("keeps createdAt as a Date", async () => {
    const task = makeTask();
    const repository = new InMemoryTaskRepository([task]);

    expect((await repository.findById(task.id))?.createdAt).toBeInstanceOf(
      Date,
    );
  });

  it("orders by createdAt descending and breaks ties by id", async () => {
    const sameTime = new Date("2026-01-01T00:00:00.000Z");
    const older = makeTask({ createdAt: new Date("2025-12-31T00:00:00.000Z") });
    const tieA = makeTask({
      id: "00000000-0000-4000-8000-00000000000a",
      createdAt: sameTime,
    });
    const tieB = makeTask({
      id: "00000000-0000-4000-8000-00000000000b",
      createdAt: sameTime,
    });
    const repository = new InMemoryTaskRepository([older, tieA, tieB]);

    const ids = (await repository.list({ limit: 10 })).map((task) => task.id);

    expect(ids).toEqual([tieB.id, tieA.id, older.id]);
  });

  it("reports whether update and delete found the task", async () => {
    const repository = new InMemoryTaskRepository();
    const missing = makeTask();

    expect(await repository.update(missing)).toBe(false);
    expect(await repository.delete(missing.id)).toBe(false);
  });
});
