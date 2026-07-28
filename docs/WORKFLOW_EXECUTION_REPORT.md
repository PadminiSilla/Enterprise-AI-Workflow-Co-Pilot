# Workflow Execution Report

This document describes how to execute and validate workflows locally after running the validation steps in ORCHESTRATION_VALIDATION_REPORT.md.

Autonomous Research Workflow
- Template: `orchestration/templates/research-workflow.json`
- Execute:

```bash
curl -X POST http://localhost:8120/api/v1/workflows/execute \
  -H 'Content-Type: application/json' \
  -d '{"workflowId":"research-basic","input":{"prompt":"Find information about X"}}'
```

- Expected behavior:
  - Orchestrator persists a new `WorkflowRun` record in Postgres.
  - A job is enqueued to `workflow:orchestrator` and consumed by orchestrator worker.
  - Orchestrator publishes `workflow.started` events to Redis channel `workflow:<jobId>:events`.
  - Agents (research, planning, summarizer, execution) pick up jobs and publish `agent.started` and `agent.completed` events.
  - Step outputs are persisted to `WorkflowStep` and logs to `AgentExecutionLog`.
  - Streaming clients connected to `/api/v1/workflows/:jobId/stream` receive SSE events for progress and completion.

Validation checklist (post-run):
- [ ] `WorkflowRun` row exists and shows `completed` status.
- [ ] Each `WorkflowStep` row exists with `completed` status and output JSON.
- [ ] `AgentExecutionLog` entries for each agent appear.
- [ ] SSE stream produced final output.

Other workflows follow the same pattern (email-analysis, meeting-intelligence, project-planning).

