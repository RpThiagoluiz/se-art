# ADR-0004: Commit hooks and Conventional Commits

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

Formatting and lint rules only help if they run before code reaches the repository. Commit messages should follow one convention, so the history is readable and could feed a changelog. CI runs the same checks, but waiting for CI to report a formatting error is slow feedback.

## Options considered

| Option                             | Pros                                                                                            | Cons                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| CI only                            | nothing to install locally                                                                      | slow feedback; noisy fix-up commits                               |
| Husky + lint-staged                | de facto standard for npm projects; installs itself through `prepare`; checks only staged files | hooks can be skipped with `--no-verify`, so CI still has to check |
| lefthook / simple-git-hooks        | lighter or faster                                                                               | less common; lefthook adds a binary                               |
| commitlint + `config-conventional` | enforces the Conventional Commits spec with clear error messages                                | one more config file                                              |
| Custom message regex in a hook     | no dependency                                                                                   | reinvents commitlint with worse messages                          |

## Decision

- **Husky** installs the git hooks (`prepare` script, `core.hooksPath=.husky/_`).
- **pre-commit** runs **lint-staged**: `eslint --fix --max-warnings=0` and `prettier --write` on staged code, `prettier --write` on staged JSON, Markdown, CSS and YAML.
- **commit-msg** runs **commitlint** with `@commitlint/config-conventional`. Scopes are free: `type(optional-scope): subject`.
- Type checking and tests are not in the pre-commit hook. They need the whole project and run in `npm run validate` and CI.

## Consequences

- A badly formatted file or a lint error cannot be committed without `--no-verify`.
- Valid: `feat: add task router`, `fix(tasks): return NOT_FOUND on update`. Rejected: `added stuff`, `Feat: x` (type must be lowercase), an empty subject.
- `prepare` runs on every `npm install`. Production installs in Docker must skip it (`--ignore-scripts` or `HUSKY=0`), because Husky is a dev dependency.
- Revisit scopes if the history gets inconsistent; `scope-enum` can lock a list later.
