# syntax=docker/dockerfile:1.7

FROM node:22-alpine

ARG PACKAGE_NAME=autonomous-planning-optimization-engine
ARG SERVICE_DIR=autonomous-planning-optimization-engine

WORKDIR /app
ENV CI=true
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV npm_config_strict_ssl=false
ENV pnpm_config_strict_ssl=false
ENV PNPM_HOME=/pnpm
ENV PNPM_STORE_PATH=/pnpm/store
ENV PATH=$PNPM_HOME:$PATH

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY types ./types
COPY backend/shared ./backend/shared
COPY backend/${SERVICE_DIR} ./backend/${SERVICE_DIR}

RUN corepack enable \
  && corepack prepare pnpm@11.5.0 --activate \
  && pnpm config set strict-ssl false

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --filter "${PACKAGE_NAME}..." --frozen-lockfile --prefer-offline

RUN pnpm --filter @enterprise-copilot/shared --if-present run build \
  && pnpm --filter "${PACKAGE_NAME}" --if-present run db:generate \
  && pnpm --filter "${PACKAGE_NAME}" --if-present run build

USER 1000:1000
CMD ["sh", "-c", "pnpm --filter \"$PACKAGE_NAME\" start"]
