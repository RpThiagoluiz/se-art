import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Same alias as tsconfig `paths`, without adding a plugin for it.
      "@": fromRoot("./src"),
      "server-only": fromRoot("./test/server-only.stub.ts"),
    },
  },
  test: {
    // Backend and shared code only for now. Component tests (jsdom) arrive with the UI.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
