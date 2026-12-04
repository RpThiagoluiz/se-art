// Commit hooks and Conventional Commits: docs/adr/0004-commit-hooks-and-conventional-commits.md
/**
 * Conventional Commits with free scopes: `type(optional-scope): subject`.
 * @type {import("@commitlint/types").UserConfig}
 */
const config = {
  extends: ["@commitlint/config-conventional"],
};

export default config;
