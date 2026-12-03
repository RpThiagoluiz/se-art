# ADR-0003: Prettier and ESLint security plugins

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The project needs consistent formatting without review discussions about style, and lint rules that catch security mistakes on both the server (Node) and the client (DOM). The Next.js ESLint config covers React and Next rules, but not formatting or security patterns.

## Options considered

Formatting:

| Option                 | Pros                                                           | Cons                                                   |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------ |
| ESLint stylistic rules | one tool                                                       | slow, configurable to death, still misses many cases   |
| Prettier               | de facto standard, near zero config, editor support everywhere | one more tool; must not conflict with ESLint           |
| Biome                  | fast, lint + format in one                                     | replaces the Next ESLint config, which we want to keep |

Security linting:

| Option                                                    | Pros                                                                                                            | Cons                                             |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Nothing extra                                             | no noise                                                                                                        | `eval`, unsafe regex or `innerHTML` slip through |
| `eslint-plugin-security`                                  | Node/JS patterns: `eval`, non-literal `RegExp`/`require`/`fs` paths, `child_process`, timing-unsafe comparisons | `detect-object-injection` is noisy without types |
| `eslint-plugin-no-unsanitized` (Mozilla)                  | DOM sinks: `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`                                     | DOM only                                         |
| `react/no-danger` (already installed via the Next config) | blocks `dangerouslySetInnerHTML`, the one way around React's escaping                                           | none                                             |
| Semgrep / CodeQL                                          | deeper analysis                                                                                                 | heavier setup; better as a CI addition later     |

## Decision

- **Prettier** with `prettier-plugin-tailwindcss`, so Tailwind classes follow Tailwind's own order. It also sorts classes inside `cn()` and `clsx()`.
- **`eslint-config-prettier`** as the last ESLint config, to turn off rules that conflict with Prettier.
- **Security**: `eslint-plugin-security` (recommended), `eslint-plugin-no-unsanitized` (recommended) and `react/no-danger` as an error.
- `security/detect-object-injection` is **off**. It flags every `obj[variable]`, mostly typed lookups like `variants[size]` where TypeScript literal unions already constrain the key. The reason is also written in `eslint.config.mjs`.

## Consequences

- `npm run format` and `npm run format:check` exist; the pre-commit hook and CI use them in later steps.
- Security rules run in `npm run lint` on server and client code with no extra command.
- `eslint-plugin-security` reports its findings as warnings, so `npm run lint` uses `--max-warnings=0`. Any warning, security or not, fails the lint and later the CI.
- Line endings are fixed to LF in Prettier, `.editorconfig` and `.gitattributes`, so Windows and Linux CI produce identical files.
- Revisit if the security plugins produce repeated false positives. Disable single rules with a written reason, never the whole plugin.
