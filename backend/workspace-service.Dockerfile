# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS pnpm-base

ARG PACKAGE_NAME
ARG SERVICE_DIR

WORKDIR /app
ENV PACKAGE_NAME=$PACKAGE_NAME
ENV SERVICE_DIR=$SERVICE_DIR
ENV NODE_ENV=production
ENV CI=true
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV NODE_OPTIONS=--use-openssl-ca
ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_STRICT_SSL=false
ENV PNPM_CONFIG_STRICT_SSL=false
ENV PNPM_CONFIG_VERIFY_STORE_INTEGRITY=false
ENV PNPM_CONFIG_FETCH_RETRIES=1
ENV PNPM_CONFIG_FETCH_RETRY_MINTIMEOUT=1000
ENV PNPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=5000
ENV PNPM_CONFIG_NETWORK_CONCURRENCY=4
ENV npm_config_strict_ssl=false
ENV pnpm_config_strict_ssl=false
ENV PNPM_HOME=/pnpm
ENV PNPM_STORE_PATH=/pnpm/store
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable \
  && corepack prepare pnpm@11.5.0 --activate \
  && pnpm config set registry https://registry.npmjs.org/ \
  && pnpm config set strict-ssl false \
  && pnpm config set verify-store-integrity false \
  && pnpm config set fetch-retries 2 \
  && pnpm config set fetch-retry-mintimeout 1000 \
  && pnpm config set fetch-retry-maxtimeout 10000 \
  && pnpm config set network-concurrency 3

FROM pnpm-base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm fetch --frozen-lockfile --reporter=append-only

COPY types ./types
COPY backend/shared ./backend/shared
COPY backend/${SERVICE_DIR} ./backend/${SERVICE_DIR}

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --filter @enterprise-copilot/shared --filter "${PACKAGE_NAME}..." --frozen-lockfile --offline --reporter=append-only

FROM deps AS build

RUN pnpm --filter @enterprise-copilot/shared exec prisma generate --schema prisma/schema.prisma \
  && pnpm --filter @enterprise-copilot/shared --if-present run build \
  && pnpm --filter "${PACKAGE_NAME}" --if-present run db:generate \
  && pnpm --filter "${PACKAGE_NAME}" --if-present run build

FROM pnpm-base AS runtime

COPY --from=build /app /app

USER 1000:1000
CMD ["sh", "-c", "pnpm --filter \"$PACKAGE_NAME\" start"]
