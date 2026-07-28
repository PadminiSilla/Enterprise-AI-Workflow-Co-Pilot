# LangGraph Orchestration

This folder contains LangGraph definitions, orchestration templates, and workflow graphs for AI agent coordination.

## Planned contents
- Graph definitions for intent routing
- Multi-agent orchestration templates
- Workflow automation patterns
- Decision nodes and human-in-the-loop scaffolding

## Starter Templates

- `templates/enterprise-workflow.json` - tenant-aware workflow automation graph with intent routing, RAG context retrieval, approval gating, execution, and analytics.

## Multi-Agent Workspace

The workspace includes five first-class agents:

- `orchestrator-agent` - routes goals, coordinates handoffs, and synthesizes outcomes.
- `research-agent` - collects facts, evidence, risks, source leads, and unknowns.
- `summarizer-agent` - summarizes long context, meetings, emails, decisions, and action items.
- `planning-agent` - creates milestones, tasks, dependencies, owners, and acceptance criteria.
- `execution-agent` - prepares safe, auditable tool actions and execution payloads.

Agent execution uses BullMQ-compatible queue contracts, Redis-backed queue configuration, workspace memory/context, prompt templates, OpenAI integration, retry/failure handling, streaming SSE responses, and execution logs.

## Workflow Examples

- `workflows/email-analysis-workflow.json`
- `workflows/meeting-summarization-workflow.json`
- `workflows/project-planning-workflow.json`
- `workflows/research-workflow.json`

## Diagrams

See `docs/architecture/diagrams/multi-agent-workspace.md` for Mermaid architecture and workflow diagrams.
