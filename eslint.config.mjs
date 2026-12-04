import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import noUnsanitized from "eslint-plugin-no-unsanitized";
import pluginSecurity from "eslint-plugin-security";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Lint and security plugins: docs/adr/0003-formatting-and-lint-security.md
const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "coverage/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),

  // Security: Node/JS patterns (eval, unsafe regex, child_process, timing attacks...).
  pluginSecurity.configs.recommended,
  {
    rules: {
      // Flags every `obj[variable]` access without type information, so it
      // mostly reports typed lookups like `variants[size]`. TypeScript literal
      // unions already constrain those keys. All other security rules stay on.
      "security/detect-object-injection": "off",
    },
  },

  // Security: DOM sinks (innerHTML, outerHTML, insertAdjacentHTML, document.write).
  noUnsanitized.configs.recommended,
  {
    rules: {
      // React escapes rendered values; this is the one way around it.
      "react/no-danger": "error",
    },
  },

  // Layer boundaries (.kiro/steering/structure.md, "Import rules"). Each file matches at
  // most one of these blocks, because a later block would replace the rule, not merge.
  // `allowTypeImports` lets client code import `type AppRouter` and friends: types are
  // erased at build time, so no server code reaches the browser.
  restrictImports(
    ["src/components/**/*.{ts,tsx}"],
    [
      forbid(
        ["@/features/*", "@/trpc/*", "@/server/*", "@tanstack/*"],
        "UI components are presentational: data comes in through props.",
      ),
    ],
  ),
  restrictImports(
    ["src/features/*/components/**/*.{ts,tsx}"],
    [
      forbid(
        ["@/trpc/*", "@tanstack/*"],
        "Components never talk to tRPC: call a hook from ../hooks instead.",
      ),
      forbid(["@/server/*"], "Client code may import server types only.", {
        allowTypeImports: true,
      }),
    ],
  ),
  restrictImports(
    ["src/features/*/hooks/**/*.{ts,tsx}"],
    [
      forbid(["@/trpc/server"], "Hooks run in the browser: use @/trpc/client."),
      forbid(["@/server/*"], "Client code may import server types only.", {
        allowTypeImports: true,
      }),
    ],
  ),
  restrictImports(
    [
      "src/app/**/*.{ts,tsx}",
      "src/lib/**/*.{ts,tsx}",
      "src/trpc/client.tsx",
      "src/trpc/query-client.ts",
    ],
    [
      forbid(
        ["@/server/*"],
        "Pages reach the backend through @/trpc/server; client code imports server types only.",
        { allowTypeImports: true },
      ),
    ],
    // Route handlers are server code and call the backend directly.
    ["src/app/api/**"],
  ),
  restrictImports(
    ["src/server/**/*.{ts,tsx}"],
    [
      forbid(
        ["@/app/*", "@/features/*", "@/components/*", "@/trpc/*", "@/lib/*"],
        "The backend does not depend on the frontend.",
      ),
    ],
  ),

  // Must stay last: turns off stylistic rules that conflict with Prettier.
  eslintConfigPrettier,
];

/** One `no-restricted-imports` block for a set of files. */
function restrictImports(files, patterns, ignores = []) {
  return {
    files,
    // Boundaries protect shipped code; tests may wire real server modules together.
    ignores: [...ignores, "**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
    },
  };
}

function forbid(group, message, options = {}) {
  return { group, message, ...options };
}

export default eslintConfig;
