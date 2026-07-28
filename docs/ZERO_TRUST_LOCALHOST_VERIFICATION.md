# Zero-Trust Localhost Verification

Generated: 2026-06-03T05:20:19.002Z

Confidence level: 60%

## Restart Results

| Restart | Passed | Frontend localhost | Frontend IPv4 | API localhost | API IPv4 | Browser |
| --- | --- | --- | --- | --- | --- | --- |
| #1 | PASS | 200 | 200 | 200 | 200 | PASS |
| #2 | PASS | 200 | 200 | 200 | 200 | PASS |
| #3 | PASS | 200 | 200 | 200 | 200 | PASS |

## Uptime Stability

Result: FAIL
Duration: 696 seconds
Samples: 6

## Reboot Simulation

Result: PASS

## Remaining Risks

- Docker Desktop engine is installed but not reachable; Docker-backed infrastructure was not part of this native UI/API startup proof.
- Node v24.16.0 is outside the package engine range >=20.12.0 <23; startup currently works but dependency behavior may differ from the declared support window.
- The reboot check is a process-level simulation: all Node processes are killed, ports are verified free, stale cache is injected, and startup is rerun. It does not restart Windows itself.

## Unresolved Issues

- One or more required zero-trust checks failed.

