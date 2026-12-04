import { describe, expect, it } from "vitest";
import {
  createTaskInputSchema,
  listTasksInputSchema,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_LIST_DEFAULT_LIMIT,
  TASK_LIST_MAX_LIMIT,
  TASK_TITLE_MAX_LENGTH,
  taskFormSchema,
  updateTaskInputSchema,
} from "./task.schema";

const VALID_ID = "4f0c8f9e-2b7a-4a51-9d0e-6a3c2b1d7e8f";

function firstIssueMessage(result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) {
  return result.error?.issues[0]?.message;
}

describe("createTaskInputSchema", () => {
  it("accepts a title and applies defaults", () => {
    expect(createTaskInputSchema.parse({ title: "Write tests" })).toEqual({
      title: "Write tests",
      description: null,
    });
  });

  it("rejects a task without a title", () => {
    const result = createTaskInputSchema.safeParse({});
    expect(result.success).toBe(false);
    expect(firstIssueMessage(result)).toBe("Title is required");
  });

  it("rejects a title made only of spaces", () => {
    const result = createTaskInputSchema.safeParse({ title: "   " });
    expect(result.success).toBe(false);
    expect(firstIssueMessage(result)).toBe("Title is required");
  });

  it("trims the title and the description", () => {
    const input = createTaskInputSchema.parse({
      title: "  Ship it  ",
      description: "  soon  ",
    });
    expect(input.title).toBe("Ship it");
    expect(input.description).toBe("soon");
  });

  it("stores an empty description as null", () => {
    expect(
      createTaskInputSchema.parse({ title: "A", description: "   " })
        .description,
    ).toBeNull();
  });

  it("rejects a title longer than the limit", () => {
    const result = createTaskInputSchema.safeParse({
      title: "a".repeat(TASK_TITLE_MAX_LENGTH + 1),
    });
    expect(firstIssueMessage(result)).toBe(
      `Title must be at most ${TASK_TITLE_MAX_LENGTH} characters`,
    );
  });

  it("rejects a description longer than the limit", () => {
    const result = createTaskInputSchema.safeParse({
      title: "A",
      description: "a".repeat(TASK_DESCRIPTION_MAX_LENGTH + 1),
    });
    expect(result.success).toBe(false);
  });

  it("rejects a status, because every task starts as pending", () => {
    expect(
      createTaskInputSchema.safeParse({ title: "A", status: "completed" })
        .success,
    ).toBe(false);
  });

  it("rejects fields owned by the server", () => {
    const result = createTaskInputSchema.safeParse({
      title: "A",
      id: VALID_ID,
      createdAt: new Date(),
    });
    expect(result.success).toBe(false);
  });
});

describe("taskFormSchema", () => {
  it("applies the create rules and accepts the status of the edit form", () => {
    expect(
      taskFormSchema.parse({ title: " Ship it ", status: "completed" }),
    ).toEqual({ title: "Ship it", description: null, status: "completed" });
    expect(taskFormSchema.safeParse({ title: "" }).success).toBe(false);
  });

  it("rejects an unknown status", () => {
    expect(
      taskFormSchema.safeParse({ title: "A", status: "archived" }).success,
    ).toBe(false);
  });
});

describe("updateTaskInputSchema", () => {
  it("accepts a partial update", () => {
    expect(
      updateTaskInputSchema.parse({ id: VALID_ID, status: "completed" }),
    ).toEqual({
      id: VALID_ID,
      status: "completed",
    });
  });

  it("rejects an id that is not a UUID", () => {
    const result = updateTaskInputSchema.safeParse({ id: "123", title: "A" });
    expect(firstIssueMessage(result)).toBe("Invalid task id");
  });

  it("rejects an empty title when the title is sent", () => {
    expect(
      updateTaskInputSchema.safeParse({ id: VALID_ID, title: "" }).success,
    ).toBe(false);
  });

  it("turns an empty or null description into null, to clear it", () => {
    expect(
      updateTaskInputSchema.parse({ id: VALID_ID, description: "" })
        .description,
    ).toBeNull();
    expect(
      updateTaskInputSchema.parse({ id: VALID_ID, description: null })
        .description,
    ).toBeNull();
  });

  it("rejects changes to fields owned by the server", () => {
    expect(
      updateTaskInputSchema.safeParse({ id: VALID_ID, createdAt: new Date() })
        .success,
    ).toBe(false);
  });
});

describe("listTasksInputSchema", () => {
  it("uses the default page size", () => {
    expect(listTasksInputSchema.parse({})).toEqual({
      limit: TASK_LIST_DEFAULT_LIMIT,
    });
  });

  it("rejects a page size outside the allowed range", () => {
    expect(listTasksInputSchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(
      listTasksInputSchema.safeParse({ limit: TASK_LIST_MAX_LIMIT + 1 })
        .success,
    ).toBe(false);
  });

  it("accepts a null cursor and strips keys added by infinite queries", () => {
    expect(
      listTasksInputSchema.parse({ cursor: null, direction: "forward" }),
    ).toEqual({
      limit: TASK_LIST_DEFAULT_LIMIT,
      cursor: null,
    });
  });
});
