import { z } from "zod";
import { nodeTypes } from "../types/workflow";

const retryPolicySchema = z.object({
  maxAttempts: z.number().int().min(1).max(10).optional(),
  backoffMs: z.number().int().min(0).max(300000).optional(),
  strategy: z.enum(["fixed", "exponential"]).optional(),
  retryableErrors: z.array(z.string().min(1)).optional()
});

const timeoutSchema = z.object({
  timeoutMs: z.number().int().min(1).max(86400000).optional(),
  heartbeatMs: z.number().int().min(1).max(3600000).optional()
});

const rollbackSchema = z.object({
  enabled: z.boolean().optional(),
  strategy: z.enum(["none", "compensating-step", "checkpoint"]).optional(),
  compensationStepId: z.string().min(1).optional()
});

export const diagramNodeSchema = z.object({
  id: z.string().min(1),
  type: z.enum(nodeTypes),
  label: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  config: z.record(z.unknown()).default({}),
  retryPolicy: retryPolicySchema.optional(),
  timeout: timeoutSchema.optional(),
  rollback: rollbackSchema.optional(),
  metadata: z.record(z.unknown()).default({})
});

export const diagramEdgeSchema = z.object({
  id: z.string().min(1).optional(),
  source: z.string().min(1),
  target: z.string().min(1),
  label: z.string().min(1).optional(),
  condition: z.string().min(1).optional(),
  metadata: z.record(z.unknown()).default({})
});

export const diagramGraphSchema = z.object({
  workflowId: z.string().min(1).optional(),
  name: z.string().min(1).default("Compiled workflow"),
  version: z.string().min(1).default("1.0.0"),
  nodes: z.array(diagramNodeSchema).min(1),
  edges: z.array(diagramEdgeSchema).default([]),
  metadata: z.record(z.unknown()).default({})
});

export const compileRequestSchema = diagramGraphSchema.extend({
  tenantId: z.string().min(1),
  options: z
    .object({
      enqueue: z.boolean().default(false),
      tags: z.array(z.string().min(1)).default([])
    })
    .default({})
});

export type CompileRequest = z.infer<typeof compileRequestSchema>;
