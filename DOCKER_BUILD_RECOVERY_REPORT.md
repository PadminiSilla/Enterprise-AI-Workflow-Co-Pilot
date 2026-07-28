# Docker Build Recovery Report

Date: 2026-06-03
Status: PARTIAL PASS

## Summary

Docker Desktop was recovered and the backend Docker template was stabilized for BuildKit registry stalls. Targeted backend image builds now use a cached `pnpm fetch` layer followed by filtered `pnpm install --offline`, which removes registry access from the service-specific install layer.

## Changes Implemented

- Updated `backend/workspace-service.Dockerfile` to use `pnpm-base`, `deps`, `build`, and `runtime` stages.
- Added `pnpm fetch --frozen-lockfile` with BuildKit cache mount `id=pnpm-store`.
- Changed filtered service installs to `pnpm install --offline`.
- Moved source copies after the fetch layer so dependency prefetch depends only on lock/workspace manifests.
- Applied the same fetch/offline multi-stage pattern to `frontend/apps/enterprise-console/Dockerfile`.
- Lowered pnpm network concurrency from 4 to 3 and widened retry max timeout to reduce registry/proxy pressure.

## Evidence

| Check | Result | Evidence |
| --- | --- | --- |
| Docker engine reachable | PASS | `docker info` returned Docker Desktop 29.4.3, BuildKit v0.29.0, 4 CPUs, 3.651 GiB memory |
| Runtime image build | PASS | `rc2-runtime-engine-proof`, created `2026-06-03T18:53:16Z`, image id `sha256:1e2e3e02ecb2...` |
| Runtime container health | PASS | `GET http://127.0.0.1:8095/health` returned HTTP 200 with `{"status":"healthy","service":"workflow-runtime-engine"}` |
| Event bus single-service Compose build | PASS | `docker-universal-event-bus-service`, created `2026-06-03T19:09:26Z`, image id `sha256:54c4817fb4a2...` |
| Full Compose build | FAIL | Docker Desktop BuildKit bake failed with `frontend grpc server closed unexpectedly` |

## BuildKit Stall Analysis

- Original stalls were concentrated in repeated per-service `pnpm install` layers.
- Logs showed long registry requests for OpenTelemetry, Prisma, Next/SWC, and TypeScript packages.
- Docker Desktop proxy was active for HTTP/HTTPS traffic.
- The full Compose build still invokes a large multi-target BuildKit bake and can fail in Docker Desktop before service build execution.

## Current Recommendation

Use single-service or batched serial builds for RC evidence on this workstation, or rerun full Compose on a release runner with more memory and a stable BuildKit backend. The Dockerfile recovery is valid, but full Compose bake remains an environment blocker.
