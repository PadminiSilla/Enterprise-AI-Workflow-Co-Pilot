# Orchestration BFF Service

Production-grade Backend-for-Frontend layer for the Enterprise AI Operating Platform.

It aggregates runtime, event bus, agent registry, authorization, memory graph, planning optimization, collaboration, and marketplace services into frontend-ready DTOs.

## APIs

- `GET /workspace/overview`
- `GET /workflow/:id/full-context`
- `GET /execution/:id/full-trace`
- `GET /copilot/context`
- `GET /marketplace/featured`
- `POST /stream/copilot`
- `GET /realtime/ws`
- `GET /health`
- `GET /ready`
- `GET /docs`
- `GET /metrics`

## Development

```bash
npm --workspace orchestration-bff-service run dev
```

## Environment

Copy `.env.example` and configure downstream service URLs. When a downstream service is unavailable, the BFF returns deterministic fallback DTOs so the frontend remains usable in local development.
