import { z } from "zod";

const retryPolicySchema = z.object({
  attempts: z.number().int().min(1).max(10).default(3),
  backoffMs: z.number().int().min(0).default(500),
  strategy: z.enum(["fixed", "exponential", "jitter"]).default("exponential")
});

export const workflowStepSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(["agent", "tool", "decision", "parallel", "human", "subworkflow"]),
  agentType: z.string().optional(),
  requiredCapabilities: z.array(z.string()).default([]),
  dependencies: z.array(z.string()).default([]),
  estimatedCost: z.number().nonnegative().optional(),
  estimatedLatencyMs: z.number().int().nonnegative().optional(),
  retryPolicy: retryPolicySchema.optional(),
  metadata: z.record(z.unknown()).optional()
});

export const workflowDefinitionSchema = z.object({
  id: z.string().min(1),
  version: z.string().optional(),
  tenantId: z.string().optional(),
  objective: z.string().optional(),
  steps: z.array(workflowStepSchema).min(1),
  constraints: z
    .object({
      maxCost: z.number().positive().optional(),
      maxLatencyMs: z.number().int().positive().optional(),
      requiredReliability: z.number().min(0).max(1).optional(),
      preferParallelism: z.boolean().optional(),
      complianceTags: z.array(z.string()).optional()
    })
    .optional(),
  metadata: z.record(z.unknown()).optional()
});

export const agentCandidateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
  capabilities: z.array(z.string()).default([]),
  successRate: z.number().min(0).max(1),
  averageLatencyMs: z.number().int().nonnegative(),
  costPerExecution: z.number().nonnegative(),
  currentLoad: z.number().min(0).max(1),
  metadata: z.record(z.unknown()).optional()
});

export const executionMetricSchema = z.object({
  workflowId: z.string(),
  stepId: z.string().optional(),
  agentId: z.string().optional(),
  status: z.enum(["succeeded", "failed", "retried", "timeout", "cancelled"]),
  latencyMs: z.number().int().nonnegative(),
  cost: z.number().nonnegative(),
  timestamp: z.string(),
  errorCode: z.string().optional()
});

export const planRequestSchema = z.object({
  workflow: workflowDefinitionSchema,
  agents: z.array(agentCandidateSchema).default([]),
  history: z.array(executionMetricSchema).default([]),
  mode: z.enum(["sync", "queued"]).default("sync")
});

export const optimizeRequestSchema = planRequestSchema.extend({
  goals: z.array(z.enum(["cost", "latency", "reliability", "parallelism"])).default(["latency", "reliability"])
});

export const simulateRequestSchema = planRequestSchema.extend({
  iterations: z.number().int().min(10).max(10000).default(250)
});

export const repairRequestSchema = planRequestSchema.extend({
  failure: z.object({
    stepId: z.string(),
    errorCode: z.string().optional(),
    message: z.string().optional(),
    failedAgentId: z.string().optional()
  })
});

export type PlanRequest = z.infer<typeof planRequestSchema>;
export type OptimizeRequest = z.infer<typeof optimizeRequestSchema>;
export type SimulateRequest = z.infer<typeof simulateRequestSchema>;
export type RepairRequest = z.infer<typeof repairRequestSchema>;
