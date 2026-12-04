import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

// Test setup: docs/adr/0005-vitest.md, docs/adr/0020-component-tests.md
export default defineConfig({
  // tsconfig keeps `jsx: "preserve"` because Next.js compiles JSX itself. Vitest has no
  // Next.js compiler, so it transforms JSX with React's automatic runtime here.
  oxc: {
    jsx: { runtime: "automatic" },
  },
  resolve: {
    alias: {
      // Same alias as tsconfig `paths`, without adding a plugin for it.
      "@": fromRoot("./src"),
      "server-only": fromRoot("./test/server-only.stub.ts"),
    },
  },
  test: {
    // The file extension picks the environment: `.ts` is server and shared code (Node),
    // `.tsx` is React components (jsdom).
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./test/setup-dom.ts"],
        },
      },
    ],
  },
});
