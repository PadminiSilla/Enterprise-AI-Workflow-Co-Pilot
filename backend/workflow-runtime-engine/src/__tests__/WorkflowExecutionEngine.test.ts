import { describe, expect, it } from "vitest";
import type { ExecutionRepository } from "../repositories/ExecutionRepository";
import { StateManager } from "../state/StateManager";
import { StepExecutor } from "../executors/StepExecutor";
import { RetryManager } from "../runtime/RetryManager";
import { WorkflowExecutionEngine } from "../runtime/WorkflowExecutionEngine";
import type { WorkflowEvent, WorkflowExecution } from "../types/workflow";

class MemoryRepository {
  executions = new Map<string, WorkflowExecution>();
  events: WorkflowEvent[] = [];

  async saveExecution(execution: WorkflowExecution) {
    this.executions.set(execution.executionId, structuredClone(execution));
  }

  async getExecution(id: string) {
    return this.executions.get(id);
  }

  async appendEvent(event: Omit<WorkflowEvent, "id" | "timestamp"> & { timestamp?: string }) {
    const full = { id: `${this.events.length + 1}`, timestamp: new Date().toISOString(), ...event } as WorkflowEvent;
    this.events.push(full);
    return full;
  }

  async listEvents() {
    return this.events;
  }
}

const workflow = {
  workflowId: "wf_runtime_test",
  name: "Runtime test",
  version: "1.0.0",
  metadata: {},
  steps: [
    {
      id: "trigger",
      name: "Trigger",
      type: "trigger" as const,
      dependencies: [],
      next: ["agent"],
      config: {},
      metadata: {},
      retryPolicy: { maxAttempts: 1, backoffMs: 0, strategy: "fixed" as const, retryableErrors: ["Error"] },
      timeout: { timeoutMs: 1000 },
      rollback: { enabled: true, strategy: "checkpoint" as const }
    },
    {
      id: "agent",
      name: "Agent",
      type: "agent" as const,
      dependencies: ["trigger"],
      next: [],
      config: { mockOutput: "ok" },
      metadata: {},
      retryPolicy: { maxAttempts: 1, backoffMs: 0, strategy: "fixed" as const, retryableErrors: ["Error"] },
      timeout: { timeoutMs: 1000 },
      rollback: { enabled: true, strategy: "checkpoint" as const }
    }
  ],
  execution: { entrypoints: ["trigger"], ordering: ["trigger", "agent"] }
};

describe("WorkflowExecutionEngine", () => {
  it("executes sequential workflows and emits lifecycle events", async () => {
    const repository = new MemoryRepository();
    const stateManager = new StateManager(repository as unknown as ExecutionRepository);
    const agentInvoker = { invoke: async () => ({ provider: "local" as const, output: { result: "ok" } }) };
    const eventBus = {
      publish: async (input: Omit<WorkflowEvent, "id" | "timestamp">) => repository.appendEvent({ ...input, payload: input.payload ?? {} })
    };
    const engine = new WorkflowExecutionEngine(
      stateManager,
      new StepExecutor(agentInvoker as never),
      new RetryManager(),
      eventBus as never
    );

    const execution = await engine.start({ workflow, input: {}, tenantId: "tenant-test", mode: "inline", governance: { costCeiling: 10, executionQuota: 5, allowedAgentCapabilities: [] } });

    expect(execution.status).toBe("completed");
    expect(execution.completedSteps).toEqual(["trigger", "agent"]);
    expect(repository.events.map((event) => event.type)).toContain("workflow.completed");
    expect(repository.events.every((event) => event.tenantId === "tenant-test")).toBe(true);
  });
});
