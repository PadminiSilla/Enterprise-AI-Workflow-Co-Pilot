# RC-1 Risk Register

Generated: 2026-05-31T12:29:30.305Z

| ID | Risk | Severity | Evidence | Mitigation |
| --- | --- | --- | --- | --- |
| RC1-RISK-001 | Unsupported local Node runtime | High | v22.22.3 | Install Node 22 LTS or Node 20 LTS and rerun rc1:env before install/build gates. |
| RC1-RISK-002 | Container and Kubernetes tooling unavailable | High | Docker, Docker Compose, Helm, and kubectl are required for deployment validation. | Install Docker Desktop, Helm, and kubectl; configure preview cluster credentials. |
| RC1-RISK-003 | TLS trust failure blocks dependency installation | High | HTTP 200 | Install enterprise CA in OS trust store and run Node with --use-system-ca; keep strict SSL enabled. |
| RC1-RISK-004 | Full build/typecheck/test gates not proven | High | TypeScript, build, workspace test, E2E, and preview gates are not all passing in current evidence. | Run full rc1:validate on a clean Node 22 machine after dependency install succeeds. |
| RC1-RISK-005 | Preview deployment not certified | Medium | Preview deployment requires Helm, kubectl, and namespace access. | Run rc1:deploy:preview against the preview namespace and attach generated deployment report. |
