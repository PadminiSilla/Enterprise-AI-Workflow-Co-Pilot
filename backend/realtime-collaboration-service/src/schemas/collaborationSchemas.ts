import { z } from "zod";

export const actorHeadersSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  displayName: z.string().optional(),
  roles: z.array(z.string()).default([])
});

export const createRoomSchema = z.object({
  tenantId: z.string().min(1),
  resourceType: z.enum(["workflow", "excalidraw", "react-flow", "execution-debug", "agent-operation"]).or(z.string().min(1)),
  resourceId: z.string().min(1),
  name: z.string().min(1).max(180),
  metadata: z.record(z.unknown()).default({})
});

export const joinRoomSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  displayName: z.string().optional(),
  role: z.enum(["viewer", "commenter", "editor", "approver", "debugger"]).default("editor")
});

export const commentSchema = z.object({
  body: z.string().min(1).max(4000),
  anchor: z.record(z.unknown()).default({})
});

export const approvalRequestSchema = z.object({
  subject: z.record(z.unknown()).default({}),
  approverId: z.string().optional()
});

export const approvalCompleteSchema = z.object({
  approvalId: z.string().min(1),
  approved: z.boolean(),
  decisionNote: z.string().max(2000).optional()
});

export const cursorSchema = z.object({
  x: z.number(),
  y: z.number(),
  viewport: z.record(z.unknown()).optional(),
  target: z.string().optional()
});

export function parseBody<TSchema extends z.ZodTypeAny>(schema: TSchema, value: unknown): z.infer<TSchema> {
  return schema.parse(value);
}
