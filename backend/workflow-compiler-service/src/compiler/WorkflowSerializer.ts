import type {
  DiagramGraph,
  DiagramNode,
  ExecutableWorkflow,
  ObservabilityHooks,
  ParsedGraph,
  RetryPolicy,
  RollbackConfig,
  TimeoutConfig,
  WorkflowStep
} from "../types/workflow";
import { stableHash } from "../utils/hash";
import { DependencyResolver } from "./DependencyResolver";

const defaultRetryPolicy: RetryPolicy = {
  maxAttempts: 3,
  backoffMs: 1000,
  strategy: "exponential",
  retryableErrors: ["TimeoutError", "RateLimitError", "TransientProviderError"]
};

const defaultTimeout: TimeoutConfig = {
  timeoutMs: 300000,
  heartbeatMs: 30000
};

const defaultRollback: RollbackConfig = {
  enabled: true,
  strategy: "checkpoint"
};

export const defaultObservability: ObservabilityHooks = {
  onStart: ["workflow.step.started"],
  onSuccess: ["workflow.step.succeeded"],
  onFailure: ["workflow.step.failed"],
  emitMetrics: true,
  trace: true
};

export class WorkflowSerializer {
  constructor(private readonly dependencies = new DependencyResolver()) {}

  serialize(graph: ParsedGraph, ordering: string[], input: DiagramGraph, tags: string[]): ExecutableWorkflow {
    const steps = ordering.map((nodeId) => this.toStep(graph, graph.nodes.get(nodeId) as DiagramNode));

    return {
      workflowId: graph.workflowId,
      name: graph.name,
      version: graph.version,
      schemaVersion: "2026-05",
      status: "compiled",
      steps,
      execution: {
        entrypoints: this.dependencies.entrypoints(graph),
        ordering,
        engineTargets: ["native", "langgraph", "temporal", "kubernetes-jobs"],
        supportsMultiAgent: steps.some((step) => step.type === "agent" || step.type === "ai-task")
      },
      metadata: {
        ...graph.metadata,
        compiledAt: new Date().toISOString(),
        compilerVersion: process.env.COMPILER_VERSION || "0.1.0",
        nodeCount: graph.nodes.size,
        edgeCount: graph.edges.length,
        graphHash: stableHash({ nodes: input.nodes, edges: input.edges }),
        tags
      },
      observability: defaultObservability
    };
  }

  private toStep(graph: ParsedGraph, node: DiagramNode): WorkflowStep {
    const outgoing = graph.outgoing.get(node.id) ?? [];
    const branches =
      node.type === "condition"
        ? Object.fromEntries(outgoing.map((edge, index) => [edge.condition ?? edge.label ?? `branch_${index + 1}`, edge.target]))
        : undefined;

    return {
      id: node.id,
      name: node.name ?? node.label ?? node.id,
      type: node.type,
      dependencies: this.dependencies.dependenciesFor(graph, node.id),
      next: this.dependencies.nextFor(graph, node.id),
      branches,
      config: node.config ?? {},
      retryPolicy: { ...defaultRetryPolicy, ...node.retryPolicy },
      timeout: { ...defaultTimeout, ...node.timeout },
      rollback: { ...defaultRollback, ...node.rollback },
      metadata: {
        ...node.metadata,
        runtime: {
          langGraphNode: node.type === "agent" || node.type === "ai-task",
          temporalActivity: true,
          kubernetesJob: node.type === "ai-task" || node.type === "agent"
        }
      },
      observability: defaultObservability
    };
  }
}
