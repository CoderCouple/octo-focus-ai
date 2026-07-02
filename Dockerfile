# syntax=docker/dockerfile:1.7
#
# Multi-stage Dockerfile for the NestJS API service.
#
# The repo is a pnpm workspace, so we install from the root context and
# only run the api service. Railway (Railpack default) tries `npm install`
# and chokes on `workspace:*` deps — this Dockerfile bypasses that entirely.
#
# Layers ordered for max cache hit on rebuilds:
#   1. pnpm binary
#   2. lockfile + workspace manifests only (deps layer)
#   3. source (built + runtime layer)

FROM node:22-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

# ─────────────────────────────────────────────────────────────
# Dependency install — hits ~every workspace package.json plus
# the pnpm lockfile. Everything else is copied later so source
# edits don't invalidate the deps layer.
# ─────────────────────────────────────────────────────────────
FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY services/api/package.json services/api/
COPY packages/shared/package.json packages/shared/
COPY packages/diagrams/package.json packages/diagrams/
COPY packages/ai/package.json packages/ai/
COPY packages/cli/package.json packages/cli/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    NODE_ENV=development pnpm install --frozen-lockfile

# ─────────────────────────────────────────────────────────────
# Build shared packages + the api. Only the packages the api
# depends on are built; the web app is skipped (Vercel handles it).
# ─────────────────────────────────────────────────────────────
FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/services/api/node_modules ./services/api/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /app/packages/diagrams/node_modules ./packages/diagrams/node_modules
COPY --from=deps /app/packages/ai/node_modules ./packages/ai/node_modules
COPY . .
RUN NODE_ENV=development pnpm --filter @octofocus/shared --filter @octofocus/diagrams --filter @octofocus/ai build \
 && NODE_ENV=development pnpm --filter @octofocus/api build

# ─────────────────────────────────────────────────────────────
# Runtime — production node_modules only, drops the dev deps.
# ─────────────────────────────────────────────────────────────
FROM base AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/pnpm-lock.yaml /app/pnpm-workspace.yaml /app/package.json ./
COPY --from=build /app/services/api/package.json ./services/api/
COPY --from=build /app/services/api/dist ./services/api/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/diagrams/package.json ./packages/diagrams/
COPY --from=build /app/packages/diagrams/dist ./packages/diagrams/dist
COPY --from=build /app/packages/ai/package.json ./packages/ai/
COPY --from=build /app/packages/ai/dist ./packages/ai/dist
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod --filter @octofocus/api...
EXPOSE 3001
CMD ["pnpm", "--filter", "@octofocus/api", "start"]
