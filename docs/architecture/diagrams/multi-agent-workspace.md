# Multi-Agent Workspace Diagrams

## Architecture

```mermaid
flowchart LR
  User[Enterprise user] --> Gateway[API Gateway]
  Gateway --> Auth[Auth Service]
  Gateway --> Orchestration[Orchestration Engine]
  Orchestration --> Queue[(BullMQ Agent Queue)]
  Queue --> Orchestrator[orchestrator-agent]
  Queue --> Research[research-agent]
  Queue --> Summarizer[summarizer-agent]
  Queue --> Planning[planning-agent]
  Queue --> Execution[execution-agent]
  Orchestration --> Memory[(Workspace Memory)]
  Orchestration --> Logs[(Agent Execution Logs)]
  Research --> OpenAI[OpenAI API]
  Summarizer --> OpenAI
  Planning --> OpenAI
  Execution --> Tools[Internal Services and Tools]
```

## Agent-To-Agent Communication

```mermaid
sequenceDiagram
  participant U as User
  participant O as Orchestrator
  participant Q as BullMQ
  participant R as Research Agent
  participant S as Summarizer Agent
  participant P as Planning Agent
  participant E as Execution Agent
  participant M as Workspace Memory

  U->>O: Goal
  O->>M: Store routing facts
  O->>Q: Enqueue research handoff
  Q->>R: Research task
  R->>M: Store findings
  R->>Q: Handoff to summarizer
  Q->>S: Summarize findings
  S->>M: Store summary and decisions
  S->>Q: Handoff to planning
  Q->>P: Create plan
  P->>M: Store milestones and tasks
  P->>Q: Handoff to execution
  Q->>E: Prepare safe actions
  E->>M: Store execution artifact
```

## Streaming Response Flow

```mermaid
sequenceDiagram
  participant Client
  participant Gateway
  participant Orchestration
  participant Agent

  Client->>Gateway: POST /api/v1/agents/{agentId}/stream
  Gateway->>Orchestration: Forward tenant-scoped SSE request
  Orchestration->>Agent: Execute task
  Agent-->>Orchestration: Partial output chunks
  Orchestration-->>Gateway: text/event-stream
  Gateway-->>Client: started/token/done events
```

## Workflow Examples

```mermaid
flowchart TD
  Email[Email analysis] --> EO[orchestrator-agent]
  EO --> ES[summarizer-agent]
  ES --> ER[research-agent]
  ER --> EP[planning-agent]
  EP --> EE[execution-agent]

  Meeting[Meeting summarization] --> MO[orchestrator-agent]
  MO --> MS[summarizer-agent]
  MS --> MP[planning-agent]
  MP --> ME[execution-agent]

  Project[Project planning] --> PO[orchestrator-agent]
  PO --> PR[research-agent]
  PR --> PP[planning-agent]
  PP --> PS[summarizer-agent]
  PS --> PE[execution-agent]

  Research[Research workflow] --> RO[orchestrator-agent]
  RO --> RR[research-agent]
  RR --> RS[summarizer-agent]
  RS --> RP[planning-agent]
```
