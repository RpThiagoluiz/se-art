export type RateLimitResult =
  { allowed: true } | { allowed: false; retryAfterMs: number };

export interface RateLimiter {
  consume(key: string): RateLimitResult;
}

interface FixedWindowOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
}

// Past this many tracked clients, expired windows are swept so memory stays bounded.
const SWEEP_THRESHOLD = 10_000;

// Rate limit for mutations: docs/adr/0012-rate-limit-mutations.md
/**
 * Fixed-window counter per key, kept in process memory. Best-effort abuse protection
 * for a single-process app: it resets on restart and is not shared between instances.
 */
export function createFixedWindowRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: FixedWindowOptions): RateLimiter {
  const windows = new Map<string, { count: number; resetAt: number }>();

  function sweepExpired(current: number) {
    for (const [key, window] of windows) {
      if (window.resetAt <= current) windows.delete(key);
    }
  }

  return {
    consume(key) {
      const current = now();
      if (windows.size > SWEEP_THRESHOLD) sweepExpired(current);

      const window = windows.get(key);
      if (!window || window.resetAt <= current) {
        windows.set(key, { count: 1, resetAt: current + windowMs });
        return { allowed: true };
      }
      if (window.count < limit) {
        window.count += 1;
        return { allowed: true };
      }
      return { allowed: false, retryAfterMs: window.resetAt - current };
    },
  };
}
