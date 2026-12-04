import { describe, expect, it } from "vitest";
import { getHealthStatus } from "@/server/modules/health/health.service";
import packageJson from "../../../../package.json";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("returns 200 with status, version, uptime and time", async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      version: packageJson.version,
      uptimeSeconds: expect.any(Number),
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.+Z$/),
    });
  });

  it("is never cached, so a stale 200 cannot hide a dead server", () => {
    expect(GET().headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("getHealthStatus", () => {
  it("reports version, whole seconds of uptime and the current time", () => {
    const now = new Date("2026-12-03T10:00:00.000Z");

    expect(getHealthStatus({ now, uptimeSeconds: 12.9 })).toEqual({
      status: "ok",
      version: packageJson.version,
      uptimeSeconds: 12,
      timestamp: "2026-12-03T10:00:00.000Z",
    });
  });
});
