import { createTRPCRouter } from "@/server/trpc/init";
import { mutationProcedure, publicProcedure } from "@/server/trpc/procedures";
import {
  createTaskInputSchema,
  listTasksInputSchema,
  taskByIdInputSchema,
  updateTaskInputSchema,
} from "@/shared/schemas/task.schema";

// Transport only: validate input with the shared schema, call the service, return.
// Errors thrown by the service are mapped by the domain-error middleware.
export const taskRouter = createTRPCRouter({
  list: publicProcedure
    .input(listTasksInputSchema)
    .query(({ ctx, input }) => ctx.taskService.list(input)),

  getById: publicProcedure
    .input(taskByIdInputSchema)
    .query(({ ctx, input }) => ctx.taskService.getById(input.id)),

  create: mutationProcedure
    .input(createTaskInputSchema)
    .mutation(({ ctx, input }) => ctx.taskService.create(input)),

  update: mutationProcedure
    .input(updateTaskInputSchema)
    .mutation(({ ctx, input }) => ctx.taskService.update(input)),

  delete: mutationProcedure
    .input(taskByIdInputSchema)
    .mutation(({ ctx, input }) => ctx.taskService.delete(input.id)),
});
