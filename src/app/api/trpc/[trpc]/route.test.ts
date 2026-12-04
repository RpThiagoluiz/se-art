import superjson from "superjson";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MUTATIONS_PER_MINUTE } from "@/server/trpc/context";

// Exercises the real HTTP handler with real Requests: wire format, superjson,
// status codes and the error shape the frontend relies on.

const globalStore = globalThis as {
  __taskRepository?: unknown;
  __mutationRateLimiter?: unknown;
};

// The handler uses the real store, so its starting content must not depend on the
// shell running the tests (for example, SEED_TASKS=true exported for Docker).
beforeEach(() => {
  vi.stubEnv("SEED_TASKS", "false");
  // The top-level import above already loaded env.ts; reload so the stub applies.
  vi.resetModules();
});

afterEach(() => {
  delete globalStore.__taskRepository;
  delete globalStore.__mutationRateLimiter;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

interface CallOptions {
  method: "GET" | "POST";
  input?: unknown;
  ip?: string;
}

// The error shape produced by `errorFormatter` in src/server/trpc/init.ts.
interface TrpcErrorBody {
  message: string;
  data: {
    code: string;
    httpStatus: number;
    stack?: string;
    zodError: { fieldErrors: Record<string, string[]> } | null;
  };
}

async function callTrpc(
  procedure: string,
  { method, input, ip = "203.0.113.10" }: CallOptions,
) {
  const { GET, POST } = await import("./route");
  const url = new URL(`http://localhost/api/trpc/${procedure}`);
  const headers: Record<string, string> = { "x-forwarded-for": ip };
  const init: RequestInit = { method, headers };

  if (method === "GET" && input !== undefined) {
    url.searchParams.set("input", JSON.stringify(superjson.serialize(input)));
  }
  if (method === "POST") {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(superjson.serialize(input));
  }

  const response = await (method === "GET" ? GET : POST)(
    new Request(url, init),
  );
  const body = await response.json();
  return {
    status: response.status,
    data: body.result
      ? superjson.deserialize<Record<string, unknown>>(body.result.data)
      : undefined,
    error: body.error
      ? superjson.deserialize<TrpcErrorBody>(body.error)
      : undefined,
  };
}

describe("/api/trpc", () => {
  it("creates and lists tasks, keeping createdAt a Date across the wire", async () => {
    const created = await callTrpc("task.create", {
      method: "POST",
      input: { title: "Over HTTP" },
    });
    expect(created.status).toBe(200);
    expect(created.data?.createdAt).toBeInstanceOf(Date);

    const listed = await callTrpc("task.list", {
      method: "GET",
      input: { limit: 10 },
    });
    expect(listed.status).toBe(200);
    expect(listed.data?.items).toEqual([created.data]);
  });

  it("accepts the extra keys sent by infinite queries", async () => {
    const listed = await callTrpc("task.list", {
      method: "GET",
      input: { limit: 2, cursor: null, direction: "forward" },
    });

    expect(listed.status).toBe(200);
  });

  it("returns 400 with a readable message and field errors for invalid input", async () => {
    const { status, error } = await callTrpc("task.create", {
      method: "POST",
      input: { title: "   " },
    });

    expect(status).toBe(400);
    expect(error?.message).toBe("Title is required");
    expect(error?.data).toMatchObject({
      code: "BAD_REQUEST",
      httpStatus: 400,
      zodError: { fieldErrors: { title: ["Title is required"] } },
    });
  });

  it("returns 404 for an unknown task", async () => {
    const { status, error } = await callTrpc("task.getById", {
      method: "GET",
      input: { id: "4f0c8f9e-2b7a-4a51-9d0e-6a3c2b1d7e8f" },
    });

    expect(status).toBe(404);
    expect(error?.message).toBe("Task not found");
    expect(error?.data.zodError).toBeNull();
  });

  it("does not accept mutations through GET", async () => {
    const { status } = await callTrpc("task.create", {
      method: "GET",
      input: { title: "A" },
    });

    expect(status).toBe(405);
  });

  it("returns 429 after too many mutations from the same client", async () => {
    for (let index = 0; index < MUTATIONS_PER_MINUTE; index++) {
      await callTrpc("task.create", {
        method: "POST",
        input: { title: `Task ${index}` },
      });
    }

    const blocked = await callTrpc("task.create", {
      method: "POST",
      input: { title: "One more" },
    });
    const otherClient = await callTrpc("task.create", {
      method: "POST",
      input: { title: "Someone else" },
      ip: "198.51.100.7",
    });

    expect(blocked.status).toBe(429);
    expect(otherClient.status).toBe(200);
  });

  it("hides internal error details and stack traces in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    globalStore.__taskRepository = {
      list: async () => {
        throw new Error("connection string with secrets");
      },
    };

    const { status, error } = await callTrpc("task.list", {
      method: "GET",
      input: {},
    });

    expect(status).toBe(500);
    expect(error?.message).toBe("Internal server error");
    expect(JSON.stringify(error)).not.toContain("secrets");
    expect(error?.data.stack).toBeUndefined();
    expect(logged).toHaveBeenCalledOnce();
  });
});
