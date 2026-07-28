# RC-6 Deployment Promotion Report

RC-6 date: 2026-06-08

## Scope

Promotion validation for dev to staging to production, including migrations, rollbacks, canaries, and health gates.

## Pipeline Evidence

`infra/pipelines/azure-devops.yml` defines validation, Terraform planning, image build/push, and AKS Helm deployment stages. `infra/k8s/platform/canary-rollout.yaml` defines a canary rollout for the BFF with 10%, 50%, and 100% traffic steps.

## Promotion Matrix

| Stage | Expected gate | Status |
| --- | --- | --- |
| Dev | Unit, smoke, integration, local platform verification | PARTIAL: scripts exist |
| Staging | Terraform plan, image publish, Helm deploy, smoke test, canary analysis | PARTIAL: pipeline exists |
| Production | Manual approval, migration gate, canary rollout, SLO gate, rollback path | BLOCKED: no live production context |

## Rollback and Canary Controls

| Control | Result | Notes |
| --- | --- | --- |
| Canary rollout | PARTIAL | Argo Rollout manifest exists for BFF. Other critical services need rollout coverage or explicit standard rollout policy. |
| Rollback | PARTIAL | Helm supports rollback, but no live rollback execution evidence exists. |
| Migrations | BLOCKED | No production migration run or rollback rehearsal was executed. |
| Health gates | PARTIAL | Probes and observability metrics exist; pipeline health-gate automation needs live validation. |

## Decision

Deployment promotion status: Not production certified.

Promotion design exists, but RC-6 requires an executed dev to staging to production promotion with migration and rollback evidence.
