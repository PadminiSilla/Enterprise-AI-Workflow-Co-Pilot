# Phase 2A — Verification

## Manual UI checks

- **Copilot header renders** with mode tabs and the Sessions/Context toggles.
- **Session rail toggle** collapses/expands the left rail and persists across refresh.
- **Context panel toggle** collapses/expands the right panel and persists across refresh.
- **70/30 layout**: on `2xl+`, main chat stays visually dominant with the right panel secondary.
- **Empty state**: create a new session (which starts with an empty message list) and confirm the chat surface shows the new empty-state UI and quick actions.
- **A11y**:
  - Mode tabs: active tab uses `aria-current="page"`.
  - Active session uses `aria-current`.
  - Chat updates announce politely via `aria-live`.
  - Chat input has an explicit label and hint association.

## Automated checks (required)

Run from repo root:

```bash
corepack pnpm run build
corepack pnpm run typecheck
corepack pnpm --filter enterprise-console run lint
corepack pnpm exec playwright install chromium
corepack pnpm run platform:start:ui -- --no-open --skip-infra --skip-install
corepack pnpm run test:e2e
```

Expected:

- Build passes
- TypeScript passes
- ESLint passes
- Playwright passes

Notes:

- If Playwright browser downloads fail with certificate errors in enterprise environments, retry with \(PowerShell\):
  - `\$env:NODE_OPTIONS="--use-system-ca"`

