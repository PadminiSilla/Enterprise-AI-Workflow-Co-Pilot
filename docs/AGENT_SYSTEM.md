# Agent System Overview

```mermaid
flowchart LR
  subgraph Agents
    Orchestrator[Orchestrator Agent]
    Planner[Planning Agent]
    Research[Research Agent]
    Summarizer[Summarizer Agent]
    Executor[Execution Agent]
  end

  Orchestrator -->|enqueues| Queue[(BullMQ / Redis)]
  Queue --> Research
  Queue --> Planner
  Queue --> Summarizer
  Queue --> Executor
  Research -->|memory| Redis[(Redis Memory)]
  Orchestrator -->|API| APIGateway[API Gateway]
```

See WORKFLOW_ARCHITECTURE.md for workflow-level diagrams and API contracts.
