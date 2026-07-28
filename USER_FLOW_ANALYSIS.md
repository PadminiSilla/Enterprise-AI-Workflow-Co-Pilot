# User Flow Analysis

Date: 2026-07-01

## Primary Enterprise Personas

### Platform Administrator

Jobs:

- Understand tenant health.
- Configure governance, billing, settings, users, teams.
- Review audit trails and policy posture.
- Approve high-risk workflows.

Best navigation path:

- Home for posture.
- Administration for controls.
- Analytics for adoption/cost.
- Command Center for direct jumps.

### AI Workflow Builder

Jobs:

- Create governed workflows.
- Use AI to generate, test, and refine automations.
- Publish reusable assets.
- Collaborate with teams.

Best navigation path:

- AI Copilot > Copilot Workspace.
- Workspace > Workflows.
- Marketplace > Publish.
- Workspace > Projects.

### SRE / Operations Engineer

Jobs:

- Detect incidents.
- Investigate failed executions.
- Inspect traces/events/runtime health.
- Escalate infrastructure issues.

Best navigation path:

- Home for alerts.
- Operations > Runtime/Executions/Events/Traces.
- Advanced > Kubernetes/Event Bus only when needed.
- Command Center command: Investigate incident.

### Developer / Agent Engineer

Jobs:

- Build agents.
- Debug reasoning and workflow failures.
- Inspect memory.
- Integrate services.

Best navigation path:

- AI Copilot > Agents.
- AI Copilot > Debug.
- AI Copilot > Memory.
- Advanced > Integrations.

### Executive / Business Stakeholder

Jobs:

- Understand value, reliability, spend, and risk.
- View summaries and reports.
- Avoid operational detail unless escalated.

Best navigation path:

- Home.
- Analytics > Reports.
- Administration > Billing if finance role.
- Demo pages only in Demo Workspace, not primary production nav.

## Critical User Flows

### Flow 1: Ask AI to Create a Workflow

Current friction:

- User can choose Copilot, Workflow Studio, Workflow Builder, Copilot Workflows, or Marketplace templates without clear hierarchy.

Target flow:

1. User opens AI Copilot.
2. Primary action: "Create workflow with AI".
3. Copilot gathers intent.
4. Generated workflow opens in Workspace > Workflows.
5. User tests, approves, publishes, or saves to project.

Navigation implication:

- AI Copilot must be a primary section.
- Workflow Studio should be under Workspace and reachable as a favorite.
- Builder should be a mode inside Studio, not a separate sidebar peer.

### Flow 2: Investigate an Incident

Current friction:

- Runtime, Observability, Executions, Events, Traces, Event Bus, Kubernetes, Live Agents, Runtime Analytics all appear at the same level.

Target flow:

1. Home shows incident or failed execution.
2. User opens Operations > Executions or uses "Investigate incident" in Command Center.
3. Execution detail links to traces, events, logs, affected agents, and runtime health.
4. Advanced tools are revealed only if investigation requires infrastructure detail.

Navigation implication:

- Operations groups all production investigation surfaces.
- Event Bus and Kubernetes move to Advanced.
- Detail pages are contextual, not sidebar items.

### Flow 3: Reuse or Publish an Asset

Current friction:

- Marketplace, Workflow Market, Agent Market, Publish Asset, My Assets all appear as peers.

Target flow:

1. User opens Marketplace > Browse.
2. Tabs/filters choose Workflows, Agents, Blueprints, Strategies.
3. User previews, imports, or deploys.
4. Publishing is a wizard launched from Marketplace > Publish or contextual action.

Navigation implication:

- Marketplace has three children: Browse, My Assets, Publish.
- Asset type pages become filters/tabs.

### Flow 4: Administer Tenant Controls

Current friction:

- Settings, Workspace Settings, Workspace Audit, Governance, Approvals, Billing are scattered.

Target flow:

1. User opens Administration.
2. Settings handles tenant/workspace config, notifications, API keys, service accounts.
3. Governance handles policy, approvals, and RBAC posture.
4. Audit Logs handles immutable activity.
5. Billing handles finance controls.

Navigation implication:

- Administration consolidates control surfaces.
- Approvals should become Governance tab/task queue unless it requires standalone daily operation.

### Flow 5: Power User Direct Navigation

Current friction:

- Power users scan a long sidebar.
- Command Center is helpful but incomplete.

Target flow:

1. User presses Ctrl+K.
2. Searches any page, workflow, agent, project, asset, or command.
3. Executes route/action without expanding the sidebar.

Navigation implication:

- Command Center becomes a primary navigation layer.
- Sidebar can stay sparse.
- Favorites cover repeated destinations.

## Where Users Are / What They Can Do / Where To Go Next

Every major page should expose:

- Breadcrumb: where am I?
- Primary action: what can I do here?
- Related links: where do I go next?
- AI assist action: how can AI help me with this page?

Examples:

- Operations > Executions: "Ask AI to summarize failures", "Open traces", "Replay events".
- AI Copilot > Memory: "Search memory", "Open graph", "Attach context to workflow".
- Marketplace > Browse: "Import template", "Compare versions", "Publish asset".
- Administration > Governance: "Review approvals", "Update policy", "View audit logs".

## Recommended First-Time Experience

First-time users should see:

- Home overview.
- Four recommended actions:
  - Ask AI
  - Create workflow
  - Investigate runtime
  - Browse marketplace
- Sidebar with only high-level sections.
- Command Center CTA in the topbar.

## Recommended Power-User Experience

Power users should get:

- Favorites above navigation.
- Ctrl+K result ranking based on usage.
- Recent pages and recently opened workflows/assets.
- Advanced section with persistent expansion preference.
- URL stability for bookmarked routes.

