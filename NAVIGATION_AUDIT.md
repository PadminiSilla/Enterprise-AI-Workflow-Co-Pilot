# Navigation Audit

Date: 2026-07-01

## Executive Summary

The current sidebar is a flat, code-oriented inventory of platform modules. It exposes roughly 40 navigation rows at once, including primary product areas, subpages, operational diagnostics, duplicate destinations, demos, and developer tools. This creates avoidable cognitive load: users must understand the system architecture before they can accomplish work.

Recommended direction: replace the flat list with a configuration-driven, workflow-based navigation model with 7 primary sections plus a collapsed Advanced section. Use Favorites and Command Center to serve power users without forcing every feature into the visible sidebar.

## Current State

Current implementation:

- File: `frontend/apps/enterprise-console/app/components/Sidebar.tsx`
- Model: flat `navigation` array
- Behavior: role filtering, active route highlighting
- Missing: hierarchy, accordion disclosure, collapsed mode, favorites, breadcrumbs, persistent sidebar state, developer/demo separation

Current visible categories are mixed together:

- Executive overview: Home, dashboard
- Workspace management: workspace, projects, teams, settings, audit
- AI work: copilot, agents, memory, recommendations, debug
- Operations: runtime, observability, executions, events, traces, deployments
- Marketplace: browse, workflow market, agent market, publish, my assets
- Administration: billing, governance, approvals, settings
- Advanced/developer tools: Kubernetes, Event Bus, Memory Graph, Integrations, Agent Console, Live Agents
- Demo routes: Executive Demo, Golden Path Demo

## Verified Navigation Issues

| Issue | Evidence | Impact |
| --- | --- | --- |
| Flat IA | `Sidebar.tsx` renders every visible item in one `nav` map. | Users cannot distinguish core workflows from advanced diagnostics. |
| Duplicates | `/agents` appears as both `Agent Registry` and `Agent Console`. | Users see two labels for the same destination. |
| Demo pages in primary nav | `Executive Demo` and `Golden Path Demo` are top-level sidebar items. | Production users see sales/demo artifacts as everyday workflow surfaces. |
| Module-first labels | Items such as `Event Bus Monitor`, `Memory Graph`, `Kubernetes Status` are exposed as peer pages. | New users must know internal platform architecture to navigate. |
| Subpages over-promoted | Copilot Debug, Copilot Memory, Runtime Analytics, Marketplace Agents, etc. appear alongside Home. | Primary nav loses hierarchy and scanability. |
| No progressive disclosure | All available items are visible at once. | Sidebar does not scale to 100+ features. |
| No favorites | Power users cannot pin high-frequency workflows. | Users must repeatedly scan the long list. |
| Search underpowered | Command Center covers a subset of pages and static objects. | Users cannot rely on search as the primary shortcut layer. |

## Target Navigation Model

Visible primary sections:

1. Home
2. Workspace
3. AI Copilot
4. Operations
5. Marketplace
6. Analytics
7. Administration
8. Advanced

Optional top rail:

- Favorites

Hidden or contextual:

- Demo Workspace
- Developer Mode
- Project-specific pages
- Detail pages
- Create/edit/publish flows

## Item-by-Item Disposition

| Current item/route | Recommended placement | Rationale |
| --- | --- | --- |
| `/dashboard`, `/` | Home | Executive overview and next-best actions. |
| `/workspace` | Workspace overview | Tenant/workspace landing page. |
| `/workspace/projects`, `/projects` | Workspace > Projects | Merge duplicate project concepts into one Projects surface. |
| `/workspace/teams` | Workspace > Teams | Resource ownership and role assignment. |
| `/workflows/studio` | Workspace > Workflows; also AI quick action | Workflow authoring is core work, not an advanced module. |
| `/workflows/builder` | Workspace > Workflows tab or contextual builder mode | Should not be a separate primary destination from Studio. |
| `/collaboration` | Workspace > Teams or contextual collaboration panel | Better as project/team context than global nav. |
| `/diagrams`, `/diagrams/[id]` | Workspace > Assets or project contextual tool | Asset-like artifact; detail route should stay out of sidebar. |
| `/copilot` | AI Copilot > Copilot Workspace | Primary AI entry point. |
| `/copilot/workflows` | AI Copilot > Create workflows | Could be a tab/action inside Copilot Workspace. |
| `/copilot/agents` | AI Copilot > Agents | Agent work belongs under AI Copilot. |
| `/agents` | AI Copilot > Agents | Remove duplicate `Agent Console` label. |
| `/agents/live` | Advanced or Operations contextual tab | Live diagnostics are not primary navigation. |
| `/copilot/memory`, `/memory` | AI Copilot > Memory | Merge semantic search and copilot memory into one Memory surface. |
| `/memory-graph` | Advanced > Memory Graph | Graph explorer is an expert tool. |
| `/copilot/recommendations` | AI Copilot > Recommendations | AI-generated next actions. |
| `/copilot/debug` | AI Copilot > Debug | Power-user AI debugging. |
| `/runtime` | Operations > Runtime | Core operational surface. |
| `/observability` | Operations > Observability | Core reliability surface. |
| `/executions`, `/executions/[id]` | Operations > Executions | Detail route is contextual. |
| `/events` | Operations > Events | Core incident investigation route. |
| `/traces` | Operations > Traces | Core incident investigation route. |
| `/event-bus` | Advanced > Event Bus | Expert operational infrastructure. |
| `/kubernetes` | Advanced > Kubernetes | Expert infrastructure surface. |
| `/deployments` | Operations > Deployments or Advanced | Keep secondary unless deployment workflows become frequent. |
| `/integrations` | Advanced > Integrations; Administration tab later | Setup-oriented, not daily nav for most users. |
| `/marketplace` | Marketplace > Browse | Primary reusable asset discovery. |
| `/marketplace/workflows` | Marketplace tab/filter | Should be a filter/tab inside Browse. |
| `/marketplace/agents` | Marketplace tab/filter | Should be a filter/tab inside Browse. |
| `/marketplace/my-assets` | Marketplace > My Assets | User-owned assets. |
| `/marketplace/publish` | Marketplace > Publish or contextual action | Action-heavy flow; acceptable secondary child. |
| `/marketplace/templates/[id]` | Marketplace detail route | Never sidebar. |
| `/analytics` | Analytics > Analytics | Business/product analytics. |
| `/analytics/runtime` | Analytics > Runtime Analytics | Secondary analytics view. |
| Reports | Analytics > Reports | Proposed destination for exports/leadership reporting. |
| `/settings` | Administration > Settings | Tenant/system settings. |
| `/workspace/settings` | Administration > Settings tab | Merge with global settings into tabbed settings. |
| `/billing` | Administration > Billing | Admin/finance workflow. |
| `/workspace/audit` | Administration > Audit Logs | Compliance route. |
| `/governance` | Administration > Governance | Policy/RBAC/compliance posture. |
| `/approvals` | Administration > Governance tab or contextual inbox | Human-in-loop approvals should surface as alerts/tasks. |
| `/demo/executive` | Demo Workspace or Developer Mode | Remove from primary nav. |
| `/demo/golden-path` | Demo Workspace or Developer Mode | Remove from primary nav. |
| `/email-intelligence`, `/meetings` | Hidden until feature flag or Workspace apps | These are domain apps, not core IA yet. |
| `/login`, `/register` | Auth flow | Outside product navigation. |

## Primary Navigation Reduction

Current sidebar exposes approximately 40 rows. Proposed default sidebar exposes:

- Favorites header when pins exist
- 7 primary workflow sections
- 1 collapsed Advanced section

Visible item reduction: about 75-80% before accordion expansion.

## Audit Recommendation

Proceed to a phased refactor after approval:

1. Introduce navigation configuration.
2. Implement accordion sidebar with persisted collapsed state.
3. Add favorites.
4. Expand Command Center index.
5. Add breadcrumbs.
6. Move demos behind Developer Mode/Demo Workspace.

