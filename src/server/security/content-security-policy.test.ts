import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "./content-security-policy";

function directives(csp: string) {
  return Object.fromEntries(
    csp.split("; ").map((directive) => {
      const [name, ...values] = directive.split(" ");
      return [name, values];
    }),
  );
}

describe("buildContentSecurityPolicy", () => {
  it("allows only scripts with this request's nonce", () => {
    const csp = directives(
      buildContentSecurityPolicy({ nonce: "abc123", isDev: false }),
    );

    expect(csp["script-src"]).toEqual([
      "'self'",
      "'nonce-abc123'",
      "'strict-dynamic'",
    ]);
  });

  it("never allows eval or inline scripts in production", () => {
    const csp = buildContentSecurityPolicy({ nonce: "abc123", isDev: false });

    expect(directives(csp)["script-src"]).not.toContain("'unsafe-eval'");
    expect(directives(csp)["script-src"]).not.toContain("'unsafe-inline'");
  });

  it("allows eval in development only, for React Refresh", () => {
    const csp = directives(
      buildContentSecurityPolicy({ nonce: "abc123", isDev: true }),
    );

    expect(csp["script-src"]).toContain("'unsafe-eval'");
  });

  it("blocks framing, plugins and foreign form targets", () => {
    const csp = directives(
      buildContentSecurityPolicy({ nonce: "abc123", isDev: false }),
    );

    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["form-action"]).toEqual(["'self'"]);
    expect(csp["base-uri"]).toEqual(["'self'"]);
  });

  it("only talks to its own origin", () => {
    const csp = directives(
      buildContentSecurityPolicy({ nonce: "abc123", isDev: false }),
    );

    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["connect-src"]).toEqual(["'self'"]);
  });
});
