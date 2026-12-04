import { z } from "zod";
import {
  DEFAULT_TASK_STATUS,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_LIST_DEFAULT_LIMIT,
  TASK_LIST_MAX_LIMIT,
  TASK_STATUSES,
  TASK_TITLE_MAX_LENGTH,
} from "../task-constants";

// Validation source: docs/adr/0007-zod-as-the-single-validation-source.md
// Single source of truth for task input rules. The tRPC router validates with these
// schemas and the form reuses them, so client and server can never disagree.

export {
  DEFAULT_TASK_STATUS,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_LIST_DEFAULT_LIMIT,
  TASK_LIST_MAX_LIMIT,
  TASK_STATUSES,
  TASK_TITLE_MAX_LENGTH,
};

export const taskStatusSchema = z.enum(TASK_STATUSES);

export const taskIdSchema = z.uuid({ error: "Invalid task id" });

// `trim()` runs before `min(1)`, so a title made only of spaces counts as empty.
const titleSchema = z
  .string({ error: "Title is required" })
  .trim()
  .min(1, { error: "Title is required" })
  .max(TASK_TITLE_MAX_LENGTH, {
    error: `Title must be at most ${TASK_TITLE_MAX_LENGTH} characters`,
  });

// An empty description is stored as `null`, so "no description" has one representation.
const descriptionSchema = z
  .string()
  .trim()
  .max(TASK_DESCRIPTION_MAX_LENGTH, {
    error: `Description must be at most ${TASK_DESCRIPTION_MAX_LENGTH} characters`,
  })
  .transform((value) => (value === "" ? null : value));

// Write inputs are strict: unknown keys such as `id` or `createdAt` are rejected,
// so a client cannot set fields the server owns.
export const createTaskInputSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema.optional().transform((value) => value ?? null),
});

// Partial update: an absent field stays unchanged; `description: null` or `""` clears it.
export const updateTaskInputSchema = z.strictObject({
  id: taskIdSchema,
  title: titleSchema.optional(),
  description: descriptionSchema.nullable().optional(),
  status: taskStatusSchema.optional(),
});

export const taskFormSchema = createTaskInputSchema.extend({
  status: taskStatusSchema.optional(),
});

export const taskByIdInputSchema = z.strictObject({
  id: taskIdSchema,
});

// Not strict on purpose: read-only, and tRPC infinite queries add their own keys
// (such as `direction`) next to `cursor`. Unknown keys are stripped.
export const listTasksInputSchema = z.object({
  limit: z
    .number()
    .int()
    .min(1)
    .max(TASK_LIST_MAX_LIMIT)
    .default(TASK_LIST_DEFAULT_LIMIT),
  cursor: z.string().max(200).nullish(),
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type CreateTaskInput = z.output<typeof createTaskInputSchema>;
export type UpdateTaskInput = z.output<typeof updateTaskInputSchema>;
export type TaskByIdInput = z.output<typeof taskByIdInputSchema>;
export type ListTasksInput = z.output<typeof listTasksInputSchema>;
