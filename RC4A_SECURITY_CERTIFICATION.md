# RC4A Security Certification

RC-4A certification date: 2026-06-08

## Certification Result

Decision: Enterprise Pilot Ready

Score: 91/100

RC-4A remediated the Critical and High findings from RC-4 sufficiently for controlled enterprise pilot readiness.

## What Changed

- Tenant context is now mandatory across BFF, Event Bus, Runtime, Compiler, Agent Registry, and Memory Graph critical paths.
- Runtime execution and event records now carry tenant_id.
- Runtime governance now enforces cost ceilings, quotas, approval roles, and agent capability restrictions.
- Canonical RBAC roles are defined and tested.
- Production secret fallback risks were removed from active deployment/config defaults.
- Marketplace assets now require ownership match, signature verification, dependency allowlist, and trusted version state.

## Certification Boundary

Enterprise Pilot Ready means suitable for controlled pilots with enterprise design partners, gateway-only public exposure, managed secrets, and monitored usage.

Not yet Enterprise Production Candidate because live abuse testing, cryptographic marketplace signing infrastructure, service-mesh identity proof, and distributed runtime quota storage are still required.
