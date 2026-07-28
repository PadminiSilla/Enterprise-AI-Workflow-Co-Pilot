import { z } from "zod";
import { supportedAgentKinds } from "../types/agent";

export const costProfileSchema = z.object({
  unit: z.enum(["request", "token", "minute", "job"]).default("request"),
  estimatedCost: z.number().min(0).default(0),
  currency: z.string().min(3).max(3).default("USD")
});

export const performanceMetricsSchema = z.object({
  successRate: z.number().min(0).max(1).default(1),
  averageLatencyMs: z.number().min(0).default(1000),
  p95LatencyMs: z.number().min(0).default(1500),
  currentLoad: z.number().min(0).default(0),
  maxConcurrency: z.number().min(1).default(10),
  weight: z.number().min(0.1).max(100).default(1)
});

export const registerAgentSchema = z.object({
  agentId: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(supportedAgentKinds),
  version: z.string().min(1),
  capabilities: z.array(z.string().min(1)).min(1),
  tenantId: z.string().min(1),
  endpoint: z.string().url().optional(),
  region: z.string().min(1).optional(),
  costProfile: costProfileSchema.default({}),
  performanceMetrics: performanceMetricsSchema.default({}),
  metadata: z.record(z.unknown()).default({})
});

export const heartbeatSchema = z.object({
  agentId: z.string().min(1),
  tenantId: z.string().min(1),
  status: z.enum(["active", "draining", "unhealthy"]).default("active"),
  health: z
    .object({
      state: z.enum(["healthy", "degraded", "unhealthy"]).default("healthy"),
      details: z.record(z.unknown()).default({})
    })
    .default({}),
  performanceMetrics: performanceMetricsSchema.partial().optional()
});

export const resolveAgentSchema = z.object({
  capability: z.string().min(1),
  tenantId: z.string().min(1),
  preferredVersion: z.string().min(1).optional(),
  requiredVersion: z.string().min(1).optional(),
  region: z.string().min(1).optional(),
  strategy: z.enum(["balanced", "lowest-cost", "lowest-latency", "highest-success-rate"]).default("balanced"),
  fallbackCapabilities: z.array(z.string().min(1)).default([]),
  excludeAgentIds: z.array(z.string().min(1)).default([])
});

export const deregisterAgentSchema = z.object({
  agentId: z.string().min(1),
  tenantId: z.string().min(1),
  reason: z.string().optional()
});

export const agentQuerySchema = z.object({
  tenantId: z.string().min(1),
  capability: z.string().min(1).optional(),
  status: z.string().min(1).optional(),
  kind: z.enum(supportedAgentKinds).optional()
});

export type RegisterAgentRequest = z.infer<typeof registerAgentSchema>;
export type HeartbeatRequest = z.infer<typeof heartbeatSchema>;
export type DeregisterAgentRequest = z.infer<typeof deregisterAgentSchema>;
