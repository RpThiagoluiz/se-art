import { describe, expect, it } from "vitest";
import { createFixedWindowRateLimiter } from "./rate-limit";

function setup(limit = 2, windowMs = 1000) {
  let time = 0;
  const limiter = createFixedWindowRateLimiter({
    limit,
    windowMs,
    now: () => time,
  });
  const advance = (ms: number) => (time += ms);
  return { limiter, advance };
}

describe("createFixedWindowRateLimiter", () => {
  it("allows up to the limit within a window", () => {
    const { limiter } = setup(2);

    expect(limiter.consume("a").allowed).toBe(true);
    expect(limiter.consume("a").allowed).toBe(true);
    expect(limiter.consume("a")).toEqual({
      allowed: false,
      retryAfterMs: 1000,
    });
  });

  it("tells how long until the window resets", () => {
    const { limiter, advance } = setup(1);
    limiter.consume("a");
    advance(400);

    expect(limiter.consume("a")).toEqual({ allowed: false, retryAfterMs: 600 });
  });

  it("starts a new window after the previous one ends", () => {
    const { limiter, advance } = setup(1);
    limiter.consume("a");
    advance(1000);

    expect(limiter.consume("a").allowed).toBe(true);
  });

  it("counts each key separately", () => {
    const { limiter } = setup(1);
    limiter.consume("a");

    expect(limiter.consume("b").allowed).toBe(true);
  });
});
