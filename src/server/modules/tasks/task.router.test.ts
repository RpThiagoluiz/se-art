import { TRPCError } from "@trpc/server";
import { describe, expect, it } from "vitest";
import { createFixedWindowRateLimiter } from "@/server/trpc/rate-limit";
import { createTestCaller } from "@/server/trpc/test-utils";

const MISSING_ID = "4f0c8f9e-2b7a-4a51-9d0e-6a3c2b1d7e8f";

describe("task router", () => {
  it("runs the full CRUD cycle", async () => {
    const caller = createTestCaller();

    const created = await caller.task.create({ title: "Write router tests" });
    expect(await caller.task.getById({ id: created.id })).toEqual(created);

    const updated = await caller.task.update({
      id: created.id,
      status: "in_progress",
    });
    expect(updated.status).toBe("in_progress");

    expect((await caller.task.list({})).items).toEqual([updated]);

    expect(await caller.task.delete({ id: created.id })).toEqual(updated);
    expect((await caller.task.list({})).items).toEqual([]);
  });

  it("pages through the list with nextCursor", async () => {
    const caller = createTestCaller();
    for (const title of ["A", "B", "C"]) await caller.task.create({ title });

    const first = await caller.task.list({ limit: 2 });
    const second = await caller.task.list({
      limit: 2,
      cursor: first.nextCursor,
    });

    expect([...first.items, ...second.items].map((task) => task.title)).toEqual(
      ["C", "B", "A"],
    );
    expect(second.nextCursor).toBeNull();
  });

  describe("errors", () => {
    it("rejects a task without a title with BAD_REQUEST", async () => {
      const caller = createTestCaller();

      // @ts-expect-error -- the type already forbids it; this checks the runtime guard.
      await expect(caller.task.create({})).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
      await expect(caller.task.create({ title: "  " })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
    });

    it("rejects server-owned fields with BAD_REQUEST", async () => {
      const caller = createTestCaller();

      await expect(
        // @ts-expect-error -- `id` is not part of the create input.
        caller.task.create({ title: "A", id: MISSING_ID }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    });

    it("rejects a status on create with BAD_REQUEST: every task starts as pending", async () => {
      const caller = createTestCaller();

      await expect(
        // @ts-expect-error -- `status` is not part of the create input.
        caller.task.create({ title: "A", status: "completed" }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
      expect((await caller.task.list({})).items).toEqual([]);
    });

    it("rejects a malformed id with BAD_REQUEST", async () => {
      const caller = createTestCaller();

      await expect(caller.task.getById({ id: "42" })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
    });

    it.each([
      [
        "getById",
        (caller: ReturnType<typeof createTestCaller>) =>
          caller.task.getById({ id: MISSING_ID }),
      ],
      [
        "update",
        (caller: ReturnType<typeof createTestCaller>) =>
          caller.task.update({ id: MISSING_ID, title: "B" }),
      ],
      [
        "delete",
        (caller: ReturnType<typeof createTestCaller>) =>
          caller.task.delete({ id: MISSING_ID }),
      ],
    ])("returns NOT_FOUND from %s for an unknown task", async (_, call) => {
      const error = await call(createTestCaller()).catch(
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(TRPCError);
      expect(error).toMatchObject({
        code: "NOT_FOUND",
        message: "Task not found",
      });
    });

    it("maps an invalid cursor to BAD_REQUEST", async () => {
      const caller = createTestCaller();

      await expect(
        caller.task.list({ cursor: "garbage" }),
      ).rejects.toMatchObject({
        code: "BAD_REQUEST",
        message: "Invalid pagination cursor",
      });
    });

    it("rate limits mutations per client with TOO_MANY_REQUESTS", async () => {
      const rateLimiter = createFixedWindowRateLimiter({
        limit: 1,
        windowMs: 60_000,
      });
      const caller = createTestCaller({ rateLimiter });
      await caller.task.create({ title: "First" });

      await expect(
        caller.task.create({ title: "Second" }),
      ).rejects.toMatchObject({
        code: "TOO_MANY_REQUESTS",
      });
    });

    it("does not rate limit queries", async () => {
      const rateLimiter = createFixedWindowRateLimiter({
        limit: 1,
        windowMs: 60_000,
      });
      const caller = createTestCaller({ rateLimiter });
      await caller.task.create({ title: "Uses the only slot" });

      await expect(caller.task.list({})).resolves.toBeDefined();
    });
  });
});
