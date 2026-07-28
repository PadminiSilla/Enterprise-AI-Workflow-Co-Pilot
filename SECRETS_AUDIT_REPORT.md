# Secrets Audit Report

RC-4 assessment date: 2026-06-08

## Result

Status: Not production ready

Secrets handling has the right direction through Azure Key Vault and External Secrets references, but local and Helm production files still include development fallback values.

## Findings

| Rating | Finding | Evidence |
| --- | --- | --- |
| Critical | Production Helm values include `INTERNAL_SERVICE_SECRET: "local-internal-secret-change-me"` for `diagram-service`. | `infra/helm/enterprise-copilot/values-production.yaml` |
| High | Docker Compose defaults JWT and internal service secrets to local fallback values. | `infra/docker/docker-compose.yml` |
| High | PostgreSQL and Neo4j local credentials are committed as defaults. | `POSTGRES_PASSWORD: copilot`, `NEO4J_PASSWORD:-neo4j_password` |
| High | OAuth token encryption key defaults to `local-development-key`. | `.env.example`, Compose, integration service config |
| Medium | `infra/k8s/secrets.yaml` contains placeholder secret values instead of sealed/external secret manifests only. | `REPLACE_WITH_KEY_VAULT_REFERENCE` |
| Medium | Several services accept optional `INTERNAL_SERVICE_SECRET`, reducing protection if unset. | shared/internal service configs |
| Low | OpenAI API key is optional and blank by default for local deterministic fallback. | Compose |

## Positive Controls

- Azure Key Vault and External Secrets are documented.
- `infra/k8s/platform/secrets-management.yaml` references ExternalSecret.
- Helm deployment can load secrets via `envFrom` and existing secret names.
- JWT secret validation requires minimum length in API Gateway config.

## Required Remediation

1. Remove production fallback secrets from Helm values.
2. Fail startup in production when JWT, internal service, OAuth encryption, database, Redis, and Neo4j secrets are missing.
3. Use ExternalSecret or sealed secret manifests only; avoid raw `Secret` placeholders in deployable production paths.
4. Add secret scanning to CI.
5. Rotate all local-default values before any enterprise pilot connected to customer data.
