import "server-only";
import { getTaskService } from "@/server/modules/tasks/task.module";
import type { TaskService } from "@/server/modules/tasks/task.service";
import { createFixedWindowRateLimiter, type RateLimiter } from "./rate-limit";

export const MUTATIONS_PER_MINUTE = 30;

export interface TRPCContext {
  taskService: TaskService;
  mutationRateLimiter: RateLimiter;
  /** Key for rate limiting. Derived from proxy headers, so it is best effort, not identity. */
  clientKey: string;
}

// Same reason as the task repository: one limiter per process, across bundles and HMR.
const globalStore = globalThis as typeof globalThis & {
  __mutationRateLimiter?: RateLimiter;
};

function getMutationRateLimiter(): RateLimiter {
  globalStore.__mutationRateLimiter ??= createFixedWindowRateLimiter({
    limit: MUTATIONS_PER_MINUTE,
    windowMs: 60_000,
  });
  return globalStore.__mutationRateLimiter;
}

export function getClientKey(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || headers.get("x-real-ip")?.trim() || "anonymous";
}

/** Used by the HTTP route handler and by the Server Component proxy (`src/trpc/server.tsx`). */
export async function createTRPCContext({
  headers,
}: {
  headers: Headers;
}): Promise<TRPCContext> {
  return {
    taskService: getTaskService(),
    mutationRateLimiter: getMutationRateLimiter(),
    clientKey: getClientKey(headers),
  };
}
