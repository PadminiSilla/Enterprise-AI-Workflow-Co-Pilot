import { z } from "zod";

const memoryType = z.enum([
  "workflow",
  "execution",
  "user",
  "organizational",
  "agent",
  "collaboration",
  "conversation",
  "episodic",
  "long_term"
]).or(z.string().min(1));

export const storeMemorySchema = z.object({
  tenantId: z.string().min(1),
  memoryType,
  subjectType: z.string().optional(),
  subjectId: z.string().optional(),
  workflowId: z.string().optional(),
  executionId: z.string().optional(),
  agentId: z.string().optional(),
  collaborationRoomId: z.string().optional(),
  title: z.string().min(1).max(240),
  content: z.string().min(1),
  summary: z.string().optional(),
  importance: z.number().min(0).max(1).default(0.5),
  confidence: z.number().min(0).max(1).default(0.8),
  tags: z.array(z.string()).default([]),
  metadata: z.record(z.unknown()).default({}),
  source: z.string().default("api"),
  expiresAt: z.string().datetime().optional()
});

export const searchMemorySchema = z.object({
  tenantId: z.string().min(1),
  query: z.string().min(1),
  memoryTypes: z.array(z.string()).optional(),
  workflowId: z.string().optional(),
  executionId: z.string().optional(),
  agentId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  limit: z.number().int().min(1).max(100).default(10),
  minScore: z.number().min(0).max(1).default(0.1)
});

export const summarizeMemorySchema = z.object({
  tenantId: z.string().min(1),
  memoryIds: z.array(z.string()).default([]),
  query: z.string().optional(),
  workflowId: z.string().optional(),
  agentId: z.string().optional(),
  maxMemories: z.number().int().min(1).max(200).default(25)
});

export const connectGraphSchema = z.object({
  tenantId: z.string().min(1),
  sourceMemoryId: z.string().min(1),
  targetMemoryId: z.string().min(1),
  relationshipType: z.string().min(1),
  weight: z.number().min(0).max(1).default(1),
  evidence: z.record(z.unknown()).default({})
});

export const graphRelationshipsQuerySchema = z.object({
  tenantId: z.string().min(1),
  memoryId: z.string().optional(),
  relationshipType: z.string().optional(),
  depth: z.coerce.number().int().min(1).max(4).default(1)
});

export function parseBody<TSchema extends z.ZodTypeAny>(schema: TSchema, value: unknown): z.infer<TSchema> {
  return schema.parse(value);
}
