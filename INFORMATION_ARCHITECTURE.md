# Information Architecture

Date: 2026-07-01

## IA Principle

The product should be organized around enterprise work:

- Understand platform posture.
- Build and improve AI workflows.
- Ask AI to investigate or create.
- Operate production workloads.
- Reuse governed assets.
- Measure adoption, cost, reliability, and outcomes.
- Administer tenants, access, billing, and policy.

The IA should not mirror service boundaries such as event bus, runtime engine, agent registry, memory graph, and Kubernetes. Those remain available, but they become progressive disclosure for expert workflows.

## Proposed Top-Level IA

### Home

Purpose: answer "what needs attention now?"

Contains:

- Mission Control Dashboard
- AI summary
- Recommendations
- Active incidents
- Recent workflows
- Cost/risk posture
- Favorite shortcuts

Primary route:

- `/dashboard`

### Workspace

Purpose: manage the human and workflow context where work happens.

Children:

- Projects
- Teams
- Workflows
- Assets

Recommended route model:

- `/workspace`
- `/workspace/projects` or canonical `/projects`
- `/workspace/teams`
- `/workflows/studio`
- `/diagrams`
- Marketplace-installed assets as contextual links

Merge/tab recommendations:

- Merge `/projects` and `/workspace/projects`.
- Treat `/workflows/builder` as a mode/tab of Workflow Studio.
- Treat `/collaboration` as a Teams/Project collaboration panel unless it becomes a full workspace collaboration product.
- Treat diagrams as Assets or project-specific artifacts.

### AI Copilot

Purpose: make AI the primary interaction model.

Children:

- Copilot Workspace
- Agents
- Memory
- Recommendations
- Debug

Recommended route model:

- `/copilot`
- `/agents`
- `/memory`
- `/copilot/recommendations`
- `/copilot/debug`

Merge/tab recommendations:

- Merge `/copilot/memory` and `/memory` into one Memory Search surface.
- Merge `/copilot/agents` and `/agents` into one Agents surface with tabs: Registry, Live, Routing, Packages.
- Keep Debug as a power-user child, not a top-level route.
- Make "Ask AI", "Create workflow", "Launch agent", and "Investigate incident" persistent actions in this section.

### Operations

Purpose: run and investigate production AI workflows.

Children:

- Runtime
- Observability
- Executions
- Events
- Traces

Recommended route model:

- `/runtime`
- `/observability`
- `/executions`
- `/events`
- `/traces`

Merge/tab recommendations:

- `/executions/[id]` remains a detail route.
- Events and Traces can remain separate for now, but should cross-link through execution/correlation IDs.
- Deployments can live here if release management is common; otherwise place in Advanced.

### Marketplace

Purpose: discover, install, govern, and publish reusable AI assets.

Children:

- Browse
- My Assets
- Publish

Recommended route model:

- `/marketplace`
- `/marketplace/my-assets`
- `/marketplace/publish`

Merge/tab recommendations:

- `/marketplace/workflows` and `/marketplace/agents` should be filters/tabs under Browse.
- `/marketplace/templates/[id]` remains a detail route.
- Publishing should be an action/wizard, reachable from Publish and contextual buttons.

### Analytics

Purpose: understand platform performance, adoption, reliability, cost, and business impact.

Children:

- Analytics
- Runtime Analytics
- Reports

Recommended route model:

- `/analytics`
- `/analytics/runtime`
- `/analytics/reports` proposed

Merge/tab recommendations:

- Reports can start as a tab of Analytics until export/subscription workflows justify a route.
- Runtime Analytics should deep-link from Operations surfaces.

### Administration

Purpose: administer tenant controls, billing, access, compliance, and governance.

Children:

- Settings
- Billing
- Audit Logs
- Governance

Recommended route model:

- `/settings`
- `/billing`
- `/workspace/audit`
- `/governance`

Merge/tab recommendations:

- Merge `/workspace/settings` into `/settings` with tabs: Tenant, Workspace, Notifications, API keys, Service accounts.
- Approvals should become a Governance tab or a notification/task inbox unless used as a daily queue.
- Workspace Organizations belongs under Settings or Governance.

### Advanced

Purpose: expert tools for operators, platform engineers, and support.

Children:

- Kubernetes
- Event Bus
- Memory Graph
- Integrations
- Agent Console
- Live Agents
- Deployments, if not in Operations

Recommended route model:

- `/kubernetes`
- `/event-bus`
- `/memory-graph`
- `/integrations`
- `/agents/live`
- `/deployments`

Behavior:

- Collapsed by default.
- Auto-expand when active.
- Can be hidden behind role/feature flags for non-technical roles.

## Demo and Developer IA

Demo pages should not appear in production primary navigation.

Recommended treatment:

- Developer Mode toggle in profile/settings.
- Demo Workspace switcher option.
- Feature flag: `NEXT_PUBLIC_SHOW_DEMO_NAV=true`.
- Command Center can find demo pages only when demo mode is enabled.

Routes:

- `/demo/executive`
- `/demo/golden-path`

## Page Necessity and Form

| Page group | Keep route? | Recommended form |
| --- | --- | --- |
| Dashboard/Home | Yes | Primary overview page. |
| Workspace overview | Yes | Landing page with cards and recent work. |
| Projects | Yes | Canonical route; merge duplicates. |
| Teams | Yes | Workspace child. |
| Workflow Studio/Builder | Yes | One route with tabs/modes. |
| Copilot Workspace | Yes | Primary AI route. |
| Copilot subfeatures | Mixed | Tabs inside Copilot unless frequent enough for direct child links. |
| Agents | Yes | One route with Registry/Live/Packages tabs. |
| Memory/Search/Graph | Mixed | Memory search as AI child; graph as Advanced. |
| Runtime/Observability | Yes | Operations children. |
| Executions/Events/Traces | Yes | Operations investigation routes. |
| Event Bus/Kubernetes | Yes | Advanced tools. |
| Marketplace subtypes | No separate nav | Browse tabs/filters. |
| Marketplace publish | Yes or action | Secondary route/wizard. |
| Analytics/Runtime Analytics | Yes | Analytics section. |
| Settings/Workspace Settings | Merge | Tabbed Administration settings. |
| Audit/Governance/Billing | Yes | Administration children. |
| Approvals | Maybe | Governance tab or task inbox. |
| Demos | Hidden | Demo Workspace/Developer Mode. |
| Detail pages | No nav | Contextual only. |

## Breadcrumb Model

Breadcrumbs should describe workflow location, not filesystem route.

Examples:

- Home
- Workspace / Projects
- Workspace / Workflows / Studio
- AI Copilot / Agents
- Operations / Executions / `exec-123`
- Marketplace / Browse / Incident Response Automation
- Administration / Governance
- Advanced / Kubernetes

Breadcrumbs should be generated from the same navigation configuration plus route metadata overrides for dynamic pages.

