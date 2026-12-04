# syntax=docker/dockerfile:1
# Decisions: docs/adr/0015-docker-image-and-compose.md; usage: docs/technical/docker.md

# Pinned to the Node major (same as .nvmrc): security patches arrive on rebuild,
# breaking upgrades do not.
ARG NODE_IMAGE=node:24-alpine

# ---- deps: install all dependencies (the build needs dev dependencies) ----
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
# Some native packages expect glibc symbols on Alpine (musl).
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
# HUSKY=0: git hooks are a developer tool and there is no .git in the build context.
RUN --mount=type=cache,target=/root/.npm \
    HUSKY=0 npm ci --no-audit --no-fund

# ---- build: compile the standalone server ----
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- runtime: only the standalone output, no npm, no source, no dev dependencies ----
FROM ${NODE_IMAGE} AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    # Docker sets HOSTNAME to the container id; Next.js would bind to that address only
    # and the health check on 127.0.0.1 would fail. Listen on all interfaces instead.
    HOSTNAME=0.0.0.0 \
    SEED_TASKS=false

# The server runs with `node server.js` only. Package managers from the base image
# are never used here, so they are removed: less code to patch and to scan.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*

# The image's built-in unprivileged user. Files stay owned by root, so the app
# cannot modify its own code at run time.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# Next.js writes its runtime cache here; the only writable path the app needs.
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
