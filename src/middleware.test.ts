import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "./middleware";

function run(path = "/") {
  const response = middleware(
    new NextRequest(new URL(path, "http://localhost")),
  );
  const csp = response.headers.get("Content-Security-Policy") ?? "";
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  // NextResponse.next({ request }) forwards overridden request headers this way.
  const forwardedNonce = response.headers.get("x-middleware-request-x-nonce");
  return { csp, nonce, forwardedNonce };
}

describe("middleware", () => {
  it("sets a Content-Security-Policy with a nonce on the response", () => {
    const { csp, nonce } = run();

    expect(csp).toContain("script-src");
    expect(nonce).toBeTruthy();
  });

  it("passes the same nonce to the app through the x-nonce request header", () => {
    const { nonce, forwardedNonce } = run("/tasks");

    expect(forwardedNonce).toBe(nonce);
  });

  it("creates a new nonce for every request", () => {
    expect(run().nonce).not.toBe(run().nonce);
  });
});
