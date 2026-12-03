import { describe, expect, it } from "vitest";
import { decodeTaskCursor, encodeTaskCursor } from "./task-cursor";
import { InvalidTaskCursorError } from "./task.errors";
import { makeTask } from "./task.test-utils";

describe("task cursor", () => {
  it("round-trips the position of a task", () => {
    const task = makeTask();

    expect(decodeTaskCursor(encodeTaskCursor(task))).toEqual({
      createdAt: task.createdAt,
      id: task.id,
    });
  });

  it.each([
    ["random text", "not-a-cursor"],
    ["missing id", Buffer.from("1767225600000:").toString("base64url")],
    [
      "non-numeric time",
      Buffer.from(`abc:${crypto.randomUUID()}`).toString("base64url"),
    ],
    [
      "id that is not a UUID",
      Buffer.from("1767225600000:42").toString("base64url"),
    ],
  ])("rejects a cursor with %s", (_, cursor) => {
    expect(() => decodeTaskCursor(cursor)).toThrow(InvalidTaskCursorError);
  });
});
