# Documentation

| Section                   | Content                                                                                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`adr/`](./adr/README.md) | Architecture Decision Records: why each library and design decision was chosen                                                                                                                     |
| `architecture/`           | Flow and communication: [backend](./architecture/backend.md) (layers, procedures, wire format, error contract), [frontend](./architecture/frontend.md) (routes, layers, SSR and hydration, states) |
| `technical/`              | [Environment variables](./technical/environment-variables.md), [security](./technical/security.md), [Docker](./technical/docker.md), [CI](./technical/ci.md)                                       |
| `frontend/`               | Component guideline and form guide                                                                                                                                                                 |

Sections without a link are written when the code they describe exists, so they document real behavior instead of intentions.

AI-facing guidance (steering, hooks, skills) lives in [`.kiro/`](../.kiro).
