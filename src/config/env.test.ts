import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("defaults SEED_TASKS to false", () => {
    expect(parseEnv({})).toEqual({ SEED_TASKS: false });
  });

  it.each([
    ["true", true],
    ["TRUE", true],
    ["1", true],
    ["false", false],
    ["0", false],
  ])("reads SEED_TASKS=%s as %s", (value, expected) => {
    expect(parseEnv({ SEED_TASKS: value }).SEED_TASKS).toBe(expected);
  });

  it("fails fast with the variable name when a value is invalid", () => {
    expect(() => parseEnv({ SEED_TASKS: "maybe" })).toThrow(/SEED_TASKS/);
  });
});
