import { taskRouter } from "@/server/modules/tasks/task.router";
import { createTRPCRouter } from "@/server/trpc/init";

export const appRouter = createTRPCRouter({
  task: taskRouter,
});

// The only thing client code imports from the server, and only as a type.
export type AppRouter = typeof appRouter;
