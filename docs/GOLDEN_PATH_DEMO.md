# Golden Path Demonstration Flow

## Goal

Show one complete end-to-end journey across the Enterprise AI Operating Platform:

1. User authenticates.
2. User opens Copilot Workspace.
3. Copilot creates a workflow from natural language.
4. Workflow Builder loads the generated graph.
5. Workflow is saved to workspace.
6. Workflow is published to Marketplace.
7. Workflow is executed.
8. Runtime Engine processes execution.
9. Event Bus emits lifecycle events.
10. Observability UI displays execution.
11. Memory Layer stores execution context.
12. Autonomous Planning Engine generates recommendations.
13. Copilot summarizes execution and optimization opportunities.

## Start

```powershell
npm.cmd run platform:start:ui
```

Open:

```text
http://localhost:3000
```

In the full Next.js shell, open:

```text
http://localhost:3000/demo/golden-path
```

When dependency installation is still blocked, the static preview exposes the same journey at:

```text
http://localhost:3000#golden-path
```

## Demo Dataset

Primary prompt:

```text
Create a governed incident response workflow that classifies production alerts, retrieves service context, requests approval for customer-impacting actions, executes remediation, publishes lifecycle events, and summarizes optimization opportunities.
```

Seeded workflow:

| Step | Owner |
| --- | --- |
| Production Alert | `universal-event-bus-service` |
| Classify Impact | `agent-registry-service` |
| Retrieve Service Context | `ai-memory-knowledge-graph-service` |
| Customer Impact Approval | `authorization-service` |
| Execute Remediation | `workflow-runtime-engine` |
| Publish Lifecycle Events | `universal-event-bus-service` |

Seeded marketplace listing:

```text
tpl-governed-incident-response
SRE Operations
v1.0.0-demo
Governance: high
```

## Demo Script

1. Open the Golden Path Demo.
2. Point out tenant and role context: `Acme Enterprise`, `Platform Administrator`.
3. Click `Run walkthrough`.
4. Narrate the progress rail as each platform capability completes.
5. Pause at generated workflow graph and explain governed nodes.
6. Show event stream and trace timeline.
7. Show memory writes and explain future retrieval.
8. Show Autonomous Planning recommendations.
9. Close on Copilot summary and optimization opportunity.

## Verification

With the local API gateway running:

```powershell
node scripts\verify-golden-path.js
```

Expected:

```text
Golden path verification passed
```

## Success Criteria

The demo is successful when:

1. The walkthrough displays 13 steps.
2. The progress indicator reaches 13/13.
3. A generated workflow graph is visible.
4. Marketplace publication state is visible.
5. Execution state reaches `succeeded`.
6. Event stream contains auth, generation, publish, execution, memory, and summary events.
7. Trace timeline shows auth, compiler, runtime, event bus, memory, and planning spans.
8. Memory layer shows at least three stored records.
9. Recommendation panel shows at least three optimization recommendations.
10. Copilot summary states that the golden path completed.

## Integration Contracts

Local gateway endpoints:

```text
GET  /api/v1/demo/golden-path
POST /api/v1/demo/golden-path/authenticate
POST /api/v1/demo/golden-path/open-copilot
POST /api/v1/demo/golden-path/generate-workflow
POST /api/v1/demo/golden-path/load-builder
POST /api/v1/demo/golden-path/save-workflow
POST /api/v1/demo/golden-path/publish-marketplace
POST /api/v1/demo/golden-path/execute-workflow
POST /api/v1/demo/golden-path/runtime-processing
POST /api/v1/demo/golden-path/event-bus
POST /api/v1/demo/golden-path/observability
POST /api/v1/demo/golden-path/memory
POST /api/v1/demo/golden-path/planning
POST /api/v1/demo/golden-path/copilot-summary
```

These are intentionally shaped as orchestration contracts so the mock gateway can be replaced by real service stitching behind the BFF.
