import type { AgentDefinition, AgentMessage, AgentResult } from "./types";
import { renderPrompt, promptTemplates } from "./prompts";
import { OpenAiAgentClient, type AgentModelClient } from "./openaiClient";

function nextMessage(message: AgentMessage, to: AgentMessage["to"], content: string): AgentMessage {
  return {
    id: `${message.workflowRunId}-${to}-${Date.now()}`,
    workflowRunId: message.workflowRunId,
    tenantId: message.tenantId,
    from: message.to,
    to,
    type: "handoff",
    content,
    context: message.context,
    createdAt: new Date().toISOString()
  };
}

function createModelResult(agentId: keyof typeof promptTemplates, model: AgentModelClient) {
  return async (message: AgentMessage, context: Parameters<AgentDefinition["execute"]>[1]): Promise<AgentResult> => {
    const prompt = renderPrompt(agentId, message.content, context.memory.facts);
    const content = await model.complete(prompt);
    return { content };
  };
}

export function createAgentRegistry(model: AgentModelClient = new OpenAiAgentClient()) {
  const researchExecute = createModelResult("research-agent", model);
  const summarizerExecute = createModelResult("summarizer-agent", model);
  const planningExecute = createModelResult("planning-agent", model);
  const executionExecute = createModelResult("execution-agent", model);

  const agents: AgentDefinition[] = [
    {
      id: "orchestrator-agent",
      displayName: "Orchestrator Agent",
      role: "Routes work, coordinates agent handoffs, and synthesizes outcomes.",
      maxAttempts: 3,
      promptTemplate: promptTemplates["orchestrator-agent"],
      async execute(message, context) {
        const lower = message.content.toLowerCase();
        const handoffs: AgentMessage[] = [];
        if (/research|source|market|competitor/.test(lower)) {
          handoffs.push(nextMessage(message, "research-agent", `Research this request: ${message.content}`));
        }
        if (/meeting|transcript|email|summar/.test(lower)) {
          handoffs.push(nextMessage(message, "summarizer-agent", `Summarize this workspace input: ${message.content}`));
        }
        if (/plan|project|roadmap|milestone/.test(lower)) {
          handoffs.push(nextMessage(message, "planning-agent", `Create a plan for: ${message.content}`));
        }
        if (/execute|send|create|update|trigger/.test(lower)) {
          handoffs.push(nextMessage(message, "execution-agent", `Prepare safe execution steps for: ${message.content}`));
        }
        if (handoffs.length === 0) {
          handoffs.push(nextMessage(message, "summarizer-agent", `Analyze and summarize: ${message.content}`));
        }
        context.memory.facts.push(`Orchestrator routed ${handoffs.length} handoff(s).`);
        return { content: `Routed to ${handoffs.map((handoff) => handoff.to).join(", ")}`, handoffs };
      }
    },
    {
      id: "research-agent",
      displayName: "Research Agent",
      role: "Collects facts, evidence, source leads, risks, and unknowns.",
      maxAttempts: 3,
      promptTemplate: promptTemplates["research-agent"],
      execute: researchExecute
    },
    {
      id: "summarizer-agent",
      displayName: "Summarizer Agent",
      role: "Creates summaries, decisions, action items, and unresolved issue lists.",
      maxAttempts: 2,
      promptTemplate: promptTemplates["summarizer-agent"],
      execute: summarizerExecute
    },
    {
      id: "planning-agent",
      displayName: "Planning Agent",
      role: "Converts goals into milestones, tasks, dependencies, and acceptance criteria.",
      maxAttempts: 3,
      promptTemplate: promptTemplates["planning-agent"],
      execute: planningExecute
    },
    {
      id: "execution-agent",
      displayName: "Execution Agent",
      role: "Prepares safe, auditable tool actions and execution plans.",
      maxAttempts: 2,
      promptTemplate: promptTemplates["execution-agent"],
      execute: executionExecute
    }
  ];

  return new Map(agents.map((agent) => [agent.id, agent]));
}
