# Excalidraw MCP Diagram Agent

This guide sets up a Claude Code workflow for turning plain-language system descriptions into editable Excalidraw diagrams.

## What It Does

The diagram agent lets you describe a workflow, architecture, data flow, or multi-agent system in natural language. Claude Code uses the Excalidraw MCP server to create native Excalidraw elements that can be moved, edited, recolored, and expanded after generation.

## Prerequisites

- Claude Code installed
- Node.js 18 or newer
- Excalidraw MCP server available through npm

## Setup

Install the Excalidraw MCP server:

```powershell
npm install -g @anthropic-ai/mcp-server-excalidraw
```

Add it to Claude Code:

```powershell
claude mcp add excalidraw -- npx @anthropic-ai/mcp-server-excalidraw
```

Verify the server is connected:

```text
/mcp
```

Claude Code should list `excalidraw` as a connected MCP server.

## Repository Files

This repository includes two reusable guidance files:

- `CLAUDE.md`: project-level diagram style, colors, and behavior.
- `.claude/skills/excalidraw-diagram-agent/SKILL.md`: a focused skill for creating diagrams from plain text.

## Starter Prompts

### Content Creation Pipeline

```text
Use the Excalidraw diagram agent.

Create an Excalidraw diagram showing a content creation pipeline:
1. Idea capture from phone, Twitter, and conversations
2. Research phase where Grok scans X and Claude analyzes
3. Script writing where Claude drafts and I refine
4. Recording and editing
5. Distribution across 6 platforms

Use arrows between each step. Color code research in blue, creation in green, and distribution in orange.
```

### RAG System

```text
Use the Excalidraw diagram agent.

Create an Excalidraw diagram showing a RAG system:
- User uploads PDFs and notes
- Documents get chunked and embedded
- Embeddings are stored in a vector database
- User asks a question
- System retrieves relevant chunks
- LLM generates an answer using retrieved context

Show the data flow with arrows. Group related components together.
```

### Multi-Agent Research System

```text
Use the Excalidraw diagram agent.

Create an Excalidraw diagram showing a multi-agent research system:
- Orchestrator agent receives a research question
- Orchestrator spawns web researcher, academic paper finder, and social media scanner agents
- Each sub-agent returns findings
- Synthesizer agent combines all findings into a report
- Report goes to the user

Show the agents as separate boxes with arrows showing communication flow.
```

## Enterprise AI Workflow Copilot Prompts

### Platform Architecture

```text
Use the Excalidraw diagram agent.

Create an editable architecture diagram for Enterprise AI Workflow Copilot.

Include:
- Enterprise console frontend
- API gateway
- Auth service
- Tenant service
- Project service
- Workflow service
- Orchestration engine
- RAG service with vector database
- Email intelligence service
- Meeting intelligence service
- Analytics service
- Integration service
- Azure infrastructure boundary

Show request flow from users through the frontend and gateway into services. Group backend services by domain and show shared governance/security concerns.
```

### Agentic Workflow

```text
Use the Excalidraw diagram agent.

Create an editable diagram of an enterprise workflow automation run:
- User submits a business goal in the enterprise console
- Intent router classifies the goal
- Orchestrator selects specialist agents
- Agents call tools and retrieve knowledge from RAG
- Human approval is requested for risky actions
- Workflow service executes approved actions
- Analytics service records outcomes

Use arrows and group orchestration, knowledge, execution, and governance.
```

## Customization

Edit `CLAUDE.md` to change the default visual language for every diagram. Edit `.claude/skills/excalidraw-diagram-agent/SKILL.md` when you want to change how Claude decomposes prompts into diagram elements.

Good customizations include:

- Product-specific color palettes
- Standard Azure icon conventions
- Default layouts for architecture reviews
- Required trust-zone or tenant-boundary groups
- Preferred terminology for agents and services

## Troubleshooting

If `excalidraw` does not appear in `/mcp`, reinstall the server and re-add it to Claude Code.

If diagrams are too dense, ask Claude to create the diagram in layers or split it into separate workflow, architecture, and data-flow views.

If the result is not easy to edit, ask Claude to recreate it with native Excalidraw primitives and fewer long labels.
