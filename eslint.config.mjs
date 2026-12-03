import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import noUnsanitized from "eslint-plugin-no-unsanitized";
import pluginSecurity from "eslint-plugin-security";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

  // Must stay last: turns off stylistic rules that conflict with Prettier.
  eslintConfigPrettier,
];

export default eslintConfig;
