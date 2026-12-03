import { afterEach, describe, expect, it, vi } from "vitest";
import { SEED_TASK_COUNT } from "./task.seed";

const globalStore = globalThis as { __taskRepository?: unknown };

afterEach(() => {
  delete globalStore.__taskRepository;
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function countStoredTasks() {
  const { getTaskService } = await import("./task.module");
  return (await getTaskService().list({ limit: 50 })).items.length;
}

describe("task module", () => {
  it("shares one repository across module reloads", async () => {
    // Simulates Next.js loading the module in two bundles, or after an HMR update.
    const first = await import("./task.module");
    vi.resetModules();
    const second = await import("./task.module");

    expect(first).not.toBe(second);
    expect(second.getTaskRepository()).toBe(first.getTaskRepository());
  });

  it("starts empty when SEED_TASKS is not set", async () => {
    vi.stubEnv("SEED_TASKS", undefined);

    expect(await countStoredTasks()).toBe(0);
  });

  it("starts empty when SEED_TASKS=false", async () => {
    vi.stubEnv("SEED_TASKS", "false");

    expect(await countStoredTasks()).toBe(0);
  });

  it("loads the sample tasks when SEED_TASKS=true", async () => {
    vi.stubEnv("SEED_TASKS", "true");

    expect(await countStoredTasks()).toBe(SEED_TASK_COUNT);
  });
});
