# Excalidraw Diagram Agent

Use this skill when the user wants to turn plain text into an editable Excalidraw diagram.

## Goal

Create a clear, beautiful, editable Excalidraw diagram from a natural-language description of a system, workflow, architecture, process, or agent collaboration pattern.

## Requirements

- Claude Code has the Excalidraw MCP server connected as `excalidraw`.
- Use native Excalidraw elements so the result remains editable.
- Prefer simple, readable diagrams over dense canvases.

## Workflow

1. Parse the user's request into:
   - Diagram type
   - Nodes or actors
   - Data, control, or communication flows
   - Groups or boundaries
   - Color semantics
   - Required labels or annotations
2. Choose a layout:
   - Workflow: left to right
   - Layered architecture: top to bottom
   - Multi-agent system: hub-and-spoke or pipeline
   - RAG system: ingestion path plus query path
   - Decision tree: top-down branching
3. Create Excalidraw elements:
   - Use boxes for services, steps, and agents.
   - Use cylinders for databases, queues, vector stores, and durable storage.
   - Use diamonds for decisions.
   - Use enclosing boxes for bounded contexts, teams, trust zones, or phases.
   - Use arrows for relationships and label arrows when useful.
4. Apply the repository color palette from `CLAUDE.md`.
5. Add a title and a compact legend when color communicates meaning.
6. Review the diagram for spacing, alignment, and editable structure.

## Default Prompt Template

Use this internal structure when generating a diagram:

```text
Create an editable Excalidraw diagram.

Diagram type: <workflow | architecture | data flow | sequence | agent graph>
Title: <short title>
Layout: <left-to-right | top-to-bottom | hub-and-spoke>

Elements:
- <node>: <role, group, color>

Connections:
- <source> -> <target>: <label or purpose>

Groups:
- <group name>: <included nodes>

Style:
- Native Excalidraw shapes only.
- Short labels.
- Clean spacing.
- Use the repository color palette.
```

## Quality Bar

The diagram is done when:

- A viewer can understand the system in under 30 seconds.
- Every arrow has a clear direction.
- Related items are visually grouped.
- Labels are short enough to edit comfortably.
- The canvas is not overloaded with explanatory prose.

## Example Requests

```text
Create an Excalidraw diagram showing a RAG system with document upload, chunking, embeddings, vector search, retrieval, and answer generation.
```

```text
Create an Excalidraw diagram showing a multi-agent research workflow with an orchestrator, three specialist agents, a synthesizer, and a final report.
```
