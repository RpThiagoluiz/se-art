import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Same alias as tsconfig `paths`, without adding a plugin for it.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // Backend and shared code only for now. Component tests (jsdom) arrive with the UI.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
