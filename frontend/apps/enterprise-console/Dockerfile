# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS pnpm-base

WORKDIR /app
ENV CI=true
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV NPM_CONFIG_STRICT_SSL=false
ENV PNPM_CONFIG_STRICT_SSL=false
ENV PNPM_HOME=/pnpm
ENV PNPM_STORE_PATH=/pnpm/store
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable \
  && corepack prepare pnpm@11.5.0 --activate \
  && pnpm config set strict-ssl false \
  && pnpm config set fetch-retries 2 \
  && pnpm config set fetch-retry-mintimeout 1000 \
  && pnpm config set fetch-retry-maxtimeout 10000 \
  && pnpm config set network-concurrency 3

FROM pnpm-base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY frontend/apps/enterprise-console/package.json ./frontend/apps/enterprise-console/package.json

RUN --mount=type=cache,id=enterprise-console-pnpm-store,target=/pnpm/store,sharing=locked \
  pnpm install --filter enterprise-console... --frozen-lockfile --prefer-offline --reporter=append-only

FROM deps AS build

COPY frontend/apps/enterprise-console ./frontend/apps/enterprise-console

RUN --mount=type=cache,id=enterprise-console-next-cache,target=/app/frontend/apps/enterprise-console/.next/cache,sharing=locked \
  pnpm --filter enterprise-console run build

FROM node:22-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=build --chown=nextjs:nodejs /app/frontend/apps/enterprise-console/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/frontend/apps/enterprise-console/.next/static ./frontend/apps/enterprise-console/.next/static

USER 1000:1000
EXPOSE 3000

CMD ["node", "frontend/apps/enterprise-console/server.js"]
