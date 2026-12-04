import { InMemoryTaskRepository } from "@/server/modules/tasks/in-memory-task.repository";
import type { TaskRepository } from "@/server/modules/tasks/task.repository";
import { createTaskService } from "@/server/modules/tasks/task.service";
import { makeTickingClock } from "@/server/modules/tasks/task.test-utils";
import { appRouter } from "@/server/routers/_app";
import type { TRPCContext } from "./context";
import { createCallerFactory } from "./init";
import { createFixedWindowRateLimiter, type RateLimiter } from "./rate-limit";

export interface TestContextOptions {
  repository?: TaskRepository;
  rateLimiter?: RateLimiter;
  clientKey?: string;
}

export function createTestContext({
  repository = new InMemoryTaskRepository(),
  rateLimiter = createFixedWindowRateLimiter({ limit: 1000, windowMs: 60_000 }),
  clientKey = "test-client",
}: TestContextOptions = {}): TRPCContext {
  return {
    taskService: createTaskService({ repository, now: makeTickingClock() }),
    mutationRateLimiter: rateLimiter,
    clientKey,
  };
}

/** A caller with its own store and limiter, so tests never share state. */
export function createTestCaller(options: TestContextOptions = {}) {
  return createCallerFactory(appRouter)(createTestContext(options));
}
