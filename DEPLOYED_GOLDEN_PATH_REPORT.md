# Deployed Golden Path Report

Date: 2026-06-03
Status: BLOCKED

## Required Path

Copilot -> Workflow Studio -> Runtime -> Event Bus -> Memory -> Planning -> Observability

## Result

The deployed Golden Path was not executed because the complete Compose stack was not deployed. Repository-level Golden Path and runtime validation remain previously validated, but those do not replace deployed-stack proof.

## Evidence Available

| Evidence Type | Status | Notes |
| --- | --- | --- |
| Runtime container log | PASS | Runtime image started in production mode and listened on `0.0.0.0:8095` |
| Runtime health metric | PASS | `/health` returned HTTP 200 |
| Event bus image | PASS | Single-service Compose build completed |
| Full service logs | NOT CAPTURED | Full stack was not running |
| Traces | NOT CAPTURED | Observability stack was not deployed |
| Screenshots | NOT CAPTURED | No deployed UI target was available |
| End-to-end metrics | NOT CAPTURED | Full deployed path was unavailable |

## Certification Impact

This remains a production-promotion blocker. Functional harness health is useful supporting evidence, but RC-2 cannot claim live integration proof until the full stack is deployed and the path is exercised against live service endpoints.
