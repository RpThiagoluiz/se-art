import { taskIdSchema } from "@/shared/schemas/task.schema";
import type { Task } from "./task.entity";
import { InvalidTaskCursorError } from "./task.errors";
import type { TaskCursor } from "./task.repository";

// Cursor pagination: docs/adr/0009-cursor-pagination.md
// The cursor is opaque to clients: base64url of "<createdAt ms>:<id>". It encodes a
// position in the order, not an index, so deletions between pages do not skip items.

export function encodeTaskCursor(task: Pick<Task, "createdAt" | "id">): string {
  return Buffer.from(`${task.createdAt.getTime()}:${task.id}`).toString(
    "base64url",
  );
}

export function decodeTaskCursor(cursor: string): TaskCursor {
  const decoded = Buffer.from(cursor, "base64url").toString("utf8");
  const separator = decoded.indexOf(":");
  const timestamp = Number(decoded.slice(0, separator));
  const id = decoded.slice(separator + 1);

  if (
    separator <= 0 ||
    !Number.isSafeInteger(timestamp) ||
    !taskIdSchema.safeParse(id).success
  ) {
    throw new InvalidTaskCursorError();
  }

  return { createdAt: new Date(timestamp), id };
}
