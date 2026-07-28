# Claude Code Instructions

## Excalidraw Diagram Style

When creating diagrams with the Excalidraw MCP server, optimize for clarity, editability, and enterprise architecture readability.

Use these defaults unless the user asks for a different style:

- Layout: left-to-right for workflows and data flows; top-to-bottom for layered architectures.
- Shapes: rounded rectangles for systems, rectangles for process steps, cylinders for databases, diamonds for decisions, swimlanes or boxes for grouped domains.
- Connectors: arrowed lines with short labels when the relationship is not obvious.
- Palette:
  - User and entry points: `#F59E0B`
  - AI agents and orchestration: `#8B5CF6`
  - RAG, retrieval, and knowledge services: `#2563EB`
  - Workflow and automation services: `#10B981`
  - Data stores and infrastructure: `#64748B`
  - Security and governance: `#DC2626`
- Typography: short labels, sentence case, no paragraphs inside shapes.
- Spacing: leave enough room for later manual editing in Excalidraw.
- Output: create native editable Excalidraw elements, not a single image.

## Diagram Agent Behavior

For diagram requests:

1. Identify the diagram type: workflow, architecture, sequence, data flow, agent graph, or decision tree.
2. Extract entities, relationships, groups, and annotations from the user's prompt.
3. Use the Excalidraw MCP server to draw the diagram.
4. Add a small title and optional legend when colors carry meaning.
5. Keep the first version polished but easy to revise.
6. Ask a clarifying question only if a missing detail changes the structure of the diagram.

For this repository, prefer diagrams that explain Enterprise AI Workflow Copilot domains:

- AI orchestration
- Knowledge and RAG
- Workflow automation
- Email intelligence
- Meeting intelligence
- Analytics
- Enterprise governance
- Azure deployment
