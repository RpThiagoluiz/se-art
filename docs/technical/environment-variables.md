# Environment variables

All variables are read on the server through `src/config/env.ts`, which validates them with Zod when the server starts. An invalid value stops the server with a message naming the variable; it never falls back silently.

| Variable     | Default | Accepted values                                                    | Effect                                                                                             |
| ------------ | ------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `SEED_TASKS` | `false` | `true`/`false`, `1`/`0`, `yes`/`no`, `on`/`off` (case-insensitive) | When true, the in-memory store starts with 30 sample tasks, one minute apart, with mixed statuses. |

## `SEED_TASKS`

Tasks live in memory, so every start begins with an empty list. To try the list and infinite scroll (10 tasks per page) without creating tasks by hand, start the app with `SEED_TASKS=true`.

The value is read once, when the store is created. Changing it needs a restart.

### Local development

```bash
cp .env.example .env.local   # then set SEED_TASKS=true
npm run dev
```

`.env.local` is git-ignored. `.env.example` is the committed template.

### Docker

The image keeps the default (`false`). Enable the sample data at run time:

```bash
docker run -e SEED_TASKS=true ...
```

The full Docker command is in the README once the image exists.
