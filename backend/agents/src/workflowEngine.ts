import type { AgentDefinition, AgentExecutionLog, AgentId, AgentMessage, WorkflowDefinition } from "./types";
import { createAgentRegistry } from "./agentRegistry";
import { InMemoryContextStore } from "./memory";
import { RedisContextStore, AuditLogger } from "./persistence";
import type { AgentModelClient } from "./openaiClient";

export class AgentExecutionLogger {
  private logs: AgentExecutionLog[] = [];

  start(message: AgentMessage, attempts: number) {
    const log: AgentExecutionLog = {
      id: `${message.workflowRunId}-${message.to}-${Date.now()}`,
      workflowRunId: message.workflowRunId,
      agentId: message.to,
      status: "running",
      input: message.content,
      attempts,
      startedAt: new Date().toISOString()
    };
    this.logs.push(log);
    return log;
  }

  complete(log: AgentExecutionLog, output: string) {
    log.status = "completed";
    log.output = output;
    log.completedAt = new Date().toISOString();
  }

  fail(log: AgentExecutionLog, error: unknown) {
    log.status = "failed";
    log.error = error instanceof Error ? error.message : String(error);
    log.completedAt = new Date().toISOString();
  }

  list(tenantWorkflowRunId?: string) {
    return tenantWorkflowRunId ? this.logs.filter((log) => log.workflowRunId === tenantWorkflowRunId) : this.logs;
  }
}

export class MultiAgentWorkspace {
  private registry: Map<AgentId, AgentDefinition>;
  private memory: any;
  private logger = new AgentExecutionLogger();
  private audit?: AuditLogger;

  constructor(modelClient?: AgentModelClient, options?: { redisUrl?: string; auditFile?: string }) {
    this.registry = createAgentRegistry(modelClient);
    if (options?.redisUrl) this.memory = new RedisContextStore(options.redisUrl);
    else this.memory = new InMemoryContextStore();
    if (options?.auditFile) this.audit = new AuditLogger(options.auditFile);
  }

  getAgents() {
    return [...this.registry.values()].map(({ execute: _execute, ...agent }) => agent);
  }

  getMemory(workflowRunId: string) {
    return this.memory.get(workflowRunId);
  }

  getLogs(workflowRunId?: string) {
    return this.logger.list(workflowRunId);
  }

  async executeMessage(message: AgentMessage, attempts = 1): Promise<string[]> {
    const agent = this.registry.get(message.to);
    if (!agent) throw new Error(`Unknown agent: ${message.to}`);
    const log = this.logger.start(message, attempts);
    try {
      const memory = await this.memory.get(message.workflowRunId);
      if (this.audit) await this.audit.audit({ event: "agent.start", agent: agent.id, workflowRunId: message.workflowRunId, input: message.content });
      const result = await agent.execute(message, { tenantId: message.tenantId, workflowRunId: message.workflowRunId, memory });
      await this.memory.appendFact(message.workflowRunId, `${agent.id}: ${result.content.slice(0, 240)}`);
      if (this.audit) await this.audit.audit({ event: "agent.complete", agent: agent.id, workflowRunId: message.workflowRunId, output: result.content });
      if (result.artifacts) this.memory.mergeArtifacts(message.workflowRunId, result.artifacts);
      this.logger.complete(log, result.content);
      const outputs = [result.content];
      for (const handoff of result.handoffs || []) {
        outputs.push(...(await this.executeMessage(handoff)));
      }
      return outputs;
    } catch (error) {
      this.logger.fail(log, error);
      if (this.audit) await this.audit.audit({ event: "agent.error", agent: message.to, workflowRunId: message.workflowRunId, error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  async executeWorkflow(workflow: WorkflowDefinition, tenantId: string, goal: string) {
    const workflowRunId = `workflow-run-${Date.now()}`;
    const entry: AgentMessage = {
      id: `${workflowRunId}-entry`,
      workflowRunId,
      tenantId,
      from: "user",
      to: workflow.entryAgent,
      type: "task",
      content: goal,
      createdAt: new Date().toISOString()
    };
    const outputs = await this.executeMessage(entry);
    return { workflowRunId, outputs, memory: this.memory.get(workflowRunId), logs: this.getLogs(workflowRunId) };
  }
}

export function createAgentMessage(input: { tenantId: string; to: AgentId; content: string; workflowRunId?: string }): AgentMessage {
  const workflowRunId = input.workflowRunId || `agent-run-${Date.now()}`;
  const traceId = `${workflowRunId}-${Math.floor(Math.random() * 100000)}`;
  return {
    id: `${workflowRunId}-${input.to}`,
    workflowRunId,
    tenantId: input.tenantId,
    from: "user",
    to: input.to,
    type: "task",
    content: input.content,
    context: { traceId },
    createdAt: new Date().toISOString()
  };
}
