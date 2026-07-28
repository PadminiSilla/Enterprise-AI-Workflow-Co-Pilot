# RC-2 Integration Evidence

Generated: 2026-06-03

## Evidence Source

`scripts/runtime-validation.js` starts the local mock API gateway and validates integrated platform flows without requiring the blocked Compose deployment.

Report: `docs/reports/runtime-validation.json`

## Results

| Check | Status | Evidence |
| --- | --- | --- |
| API health check | PASS | `http://localhost:8080/health returned success` |
| Golden Path execution | PASS | 13 Golden Path steps completed |
| Copilot validation | PASS | Copilot summary available |
| Marketplace validation | PASS | Marketplace listing `tpl-governed-incident-response` available |
| Workspace validation | PASS | 3 workspace projects available |
| Memory validation | PASS | 3 memory records available |

## Scope Boundary

This is functional integration evidence against the repository harness. It is not a substitute for deployed-stack integration proof because Compose build/up did not complete.

