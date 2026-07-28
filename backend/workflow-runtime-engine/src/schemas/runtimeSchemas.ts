import { z } from "zod";

const retryPolicySchema = z.object({
  maxAttempts: z.number().int().min(1).max(20).default(3),
  backoffMs: z.number().int().min(0).max(900000).default(1000),
  strategy: z.enum(["fixed", "exponential"]).default("exponential"),
  retryableErrors: z.array(z.string()).default(["TimeoutError", "TransientProviderError", "RateLimitError"])
});

const timeoutSchema = z.object({
  timeoutMs: z.number().int().min(1).max(86400000).default(300000),
  heartbeatMs: z.number().int().min(1).max(3600000).optional()
});

const rollbackSchema = z.object({
  enabled: z.boolean().default(true),
  strategy: z.enum(["none", "compensating-step", "checkpoint"]).default("checkpoint"),
  compensationStepId: z.string().min(1).optional()
});

export const workflowStepSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(["agent", "condition", "trigger", "webhook", "ai-task", "human-review", "approval", "delay", "loop", "parallel"]),
  dependencies: z.array(z.string()).default([]),
  next: z.array(z.string()).default([]),
  branches: z.record(z.string()).optional(),
  config: z.record(z.unknown()).default({}),
  retryPolicy: retryPolicySchema.default({}),
  timeout: timeoutSchema.default({}),
  rollback: rollbackSchema.default({}),
  metadata: z.record(z.unknown()).default({})
});

export const executableWorkflowSchema = z.object({
  workflowId: z.string().min(1),
  name: z.string().min(1),
  version: z.string().min(1),
  steps: z.array(workflowStepSchema).min(1),
  execution: z.object({
    entrypoints: z.array(z.string()).min(1),
    ordering: z.array(z.string()).min(1),
    engineTargets: z.array(z.string()).optional(),
    supportsMultiAgent: z.boolean().optional()
  }),
  metadata: z.record(z.unknown()).default({})
});

export const executeRequestSchema = z.object({
  workflow: executableWorkflowSchema,
  input: z.record(z.unknown()).default({}),
  tenantId: z.string().min(1),
  ownerId: z.string().min(1).optional(),
  correlationId: z.string().min(1).optional(),
  mode: z.enum(["inline", "queued"]).default("inline"),
  governance: z
    .object({
      costCeiling: z.number().min(0).max(100000).default(100),
      executionQuota: z.number().int().min(1).max(10000).default(100),
      allowedAgentCapabilities: z.array(z.string().min(1)).default([])
    })
    .default({})
});

export const resumeRequestSchema = z.object({
  signal: z.enum(["approved", "rejected", "continue"]).default("continue"),
  stepId: z.string().min(1).optional(),
  payload: z.record(z.unknown()).default({})
});

export type ExecuteRequest = z.infer<typeof executeRequestSchema>;
export type ResumeRequest = z.infer<typeof resumeRequestSchema>;
