## What

<!-- Short description of the change and why it is needed. -->

## How to test

<!-- Steps a reviewer can follow, if any beyond the checks below. -->

## Checklist

- [ ] `npm run validate` passes locally (lint, typecheck, format, unit tests)
- [ ] `npm run build` works
- [ ] `docker compose up --build --wait` starts healthy (when Docker, config or server code changed)
- [ ] New or changed behavior has tests
- [ ] Docs updated where needed (README, `docs/`, ADR for a new dependency or decision)
- [ ] No secrets, credentials or `.env` files committed
- [ ] Commits follow Conventional Commits
