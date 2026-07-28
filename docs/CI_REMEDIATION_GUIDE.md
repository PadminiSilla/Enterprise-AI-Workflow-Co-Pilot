# CI Remediation Guide

Updated: 2026-05-31

## Standard Node and pnpm Setup

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 20
    cache: pnpm
- run: corepack enable
- run: corepack pnpm install --frozen-lockfile
```

Self-hosted Windows runners behind enterprise TLS interception must install the enterprise CA and set:

```yaml
env:
  NODE_OPTIONS: --use-system-ca
```

Do not disable SSL verification in CI.

## Required Gates

```yaml
- run: corepack pnpm run repo:verify
- run: corepack pnpm run format:check
- run: corepack pnpm run typecheck
- run: corepack pnpm run test:workspaces
- run: corepack pnpm run demo:golden-path:verify
- run: corepack pnpm run validate:deploy
```

## Preview Environment Prerequisites

- Docker available for image builds and compose validation.
- Helm available for chart lint and preview release validation.
- Kubernetes credentials scoped to the preview namespace.
- Frozen pnpm install completes before image build.
- `repo:verify` and `typecheck` pass before deployment.
- Preview smoke or Golden Path check runs after the release is available.

## Failure Policy

- Missing `pnpm-lock.yaml`, alternate lockfiles, unmanaged dependency ranges, TypeScript reference drift, or circular workspace dependencies are blocking failures.
- Missing Helm/Docker on preview jobs is a runner provisioning failure, not an application failure.
- TLS errors must be fixed by runner trust-store remediation, not by disabling strict SSL.
