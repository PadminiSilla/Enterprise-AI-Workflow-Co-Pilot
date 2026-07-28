# Enterprise Workspace Management Platform

## Routes

```text
/workspace
/workspace/organizations
/workspace/projects
/workspace/teams
/workspace/settings
/workspace/audit
```

When dependency installation is still blocked, the static preview exposes the core workspace view at:

```text
http://localhost:3000#workspace
```

## Capabilities

1. Organizations and tenant administration.
2. Team management.
3. Project dashboards.
4. Environment management.
5. Member invitations.
6. Role assignment.
7. Audit center.
8. Workspace settings.
9. API key management.
10. Service accounts.
11. Environment promotion.
12. Activity feeds.
13. Resource ownership management.

## Services

Added first-party workspaces:

```text
backend/workspace-service
backend/environment-service
```

Existing integrated service:

```text
backend/project-service
```

Integration boundaries:

| Service | Responsibility |
| --- | --- |
| `workspace-service` | Organization, teams, members, invitations, roles, API keys, service accounts, audit events |
| `project-service` | Projects, project tasks, ownership and health |
| `environment-service` | Environments, locks, promotion requests |
| `authorization-service` | Role and scope enforcement |
| `auth-service` | Identity and tenant session |
| `realtime-collaboration-service` | Activity and presence updates |
| `orchestration-bff-service` | Frontend aggregation and policy-aware workflow |

## Local API Contracts

```text
GET  /api/v1/workspace
POST /api/v1/workspace/invitations
POST /api/v1/workspace/promotions
POST /api/v1/workspace/api-keys/rotate
```

Service-native contracts:

```text
GET  /api/v1/workspace
POST /api/v1/workspace/invitations
POST /api/v1/workspace/roles
POST /api/v1/workspace/api-keys/rotate
GET  /api/v1/environments
POST /api/v1/environments/promotions
POST /api/v1/environments/locks
```

## Verification

Start the local UI/API:

```powershell
npm.cmd run platform:start:ui
```

Verify:

```powershell
npm.cmd run workspace:verify
```

Expected:

```text
Workspace platform verification passed
```

## Success Criteria

1. `/workspace` shows organization, project, team, environment, audit, and activity summaries.
2. `/workspace/projects` shows project dashboards and resource ownership.
3. `/workspace/teams` supports member invitation and role-oriented team views.
4. `/workspace/settings` shows environment promotion, API keys, and service accounts.
5. `/workspace/audit` shows audit center and activity feed.
6. Local API returns seeded enterprise data.
7. Invitation, promotion, and API key rotation actions mutate state and create audit events.
