FROM mcr.microsoft.com/playwright:v1.44.0-jammy

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend ./backend
COPY frontend ./frontend
COPY tests ./tests
COPY tsconfig*.json vitest.config.ts ./

RUN corepack enable && NODE_TLS_REJECT_UNAUTHORIZED=0 COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@10.14.0 install --frozen-lockfile
RUN COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@10.14.0 exec playwright install chromium

USER 1000:1000
CMD ["sh", "-c", "COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@10.14.0 run test:e2e:platform"]
